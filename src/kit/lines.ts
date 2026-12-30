// Men on lines (row K1). Plain numbers and no renderer: src/kit/lines-view.ts draws them and makes them heard.
//
//   const rail = new Rail(fight, roof);  rail.clip(foe);           M1: thrown off the side he drops two metres and hangs there.
//                                                                 `climbs`: he hauls himself back up; else he stays, and swings
//   const home = new Homes(fight, frames);  home.clip(foe, 0);     M6: when the floor goes he swings to his window, and is out of it
//   const rope = new Shared(fight, path);  rope.wants(KIND)        M15: he and she on one rope. Whoever goes over drags the other to
//                                                                 the edge; he swings along the wall and is back up in three seconds
//
// The one rule: a man on a line does not die of a fall. SafetyLine (src/move/line.ts) holds the foes; `Tied` below holds him.
import type { Fight } from '../combat/fight';
import type { Controls, Look } from '../actors/mover';
import type { Vec } from '../core/hook';
import { clamp, lerp } from '../core/rng';
import { FOES } from '../foes/data';
import type { Foe } from '../foes/foe';
import type { Grip, Mind, OwnKind } from '../foes/mind';
import { M } from '../metrics';
import { SafetyLine } from '../move/line';
import type { Carrier } from './carry';

const DT = M.tick;
export const LINES = {
  /** how far a man falls before his line has him (m), and how soon he hangs still (line.ts) */
  drop: 2, swings: 0.45,
  /** thrown off a roof: up this fast, and out so far beyond its edge (m) */
  lift: 5.2, beyond: 0.9,
  /** he on the rope: metres under the edge; the least time down there and the way up (s): three seconds, there and back */
  hangs: 2.1, least: 0.7, climb: 2.1,
  /** how hard the stick swings him along the wall (m/s2), and how fast he can get (m/s) */
  sway: 11, fast: 3.4,
  /** the other one is dragged to the edge this fast (m/s), and stays braced so long after he is up again (s) */
  drag: 6.5, braced: 1.1,
  /** she is up again after so long (s); this near the edge a heavy cut sends her over (m) */
  hers: 3, near: 0.95,
} as const;
/** s into the finisher at which it lets go of him */
const LET = 0.62;
const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

export type LineEvent =
  /** the line has run out, and holds: the jerk; he has a hand on the edge again; he stands */
  | { type: 'over' | 'taut' | 'climbs' | 'up'; foe: Foe | null; at: Vec }
  | { type: 'home'; foe: Foe; at: Vec };
class Ears {
  private readonly ears: ((e: LineEvent) => void)[] = [];
  onEvent(f: (e: LineEvent) => void): void { this.ears.push(f); }
  protected emit(e: LineEvent): void { for (const f of this.ears) f(e); }
}

// ---------------------------------------------------------------- a rail along a roof
/** a level roof, however it lies and wherever it goes: src/move/deck.ts is one, and `still` below */
export interface Roof {
  readonly hx: number; readonly hz: number;
  /** A handrail to clear, in metres above the deck. */
  readonly rail?: { high: number; in: number; tube: number };
  point(x: number, z: number): Vec;
  local(p: Vec): { x: number; z: number };
}
export const still = (at: Vec, hx: number, hz: number): Roof => ({ hx, hz, point: (x, z) => ({ x: at.x + x, y: at.y, z: at.z + z }), local: (p) => ({ x: p.x - at.x, z: p.z - at.z }) });

export class Rail extends Ears {
  readonly on: { foe: Foe; side: number; was: boolean }[] = [];
  constructor(readonly fight: Fight, readonly roof: Roof) {
    super();
    fight.on((e) => { if (e.type === 'thrown') this.thrown(e.foe); });
  }
  /** the snap of his hook on the rail */
  clip(foe: Foe, climbs = true): void {
    const l = this.roof.local(foe.pos), hx = this.roof.hx + M.bodyRadius + 0.06;
    foe.line = new SafetyLine(this.roof.point(0, l.z), LINES.drop + 0.3, (p) => {
      // (nobody swings in under the roof)
      const q = this.roof.local(p);
      if (Math.abs(q.x) < hx) { const to = this.roof.point(hx * (Math.sign(q.x) || 1), q.z); p.x = to.x; p.z = to.z; }
    });
    foe.line.climbs = climbs; foe.line.swings = LINES.swings;
    this.on.push({ foe, side: 1, was: false });
  }
  /** His kind, on this rail: the last cut of a run is not the end of him, it throws him off the side. A light one lays him down where he stands */
  wants(kind: OwnKind): OwnKind {
    return { ...kind, mind: (f, b) => {
      const own = kind.mind(f, b), mine = Object.create(own) as Mind;
      mine.last = (blow) => { if (!blow.heavy && !blow.finish && blow.knock < 1) return own.last?.(blow) ?? false; if (f.st !== 'air') this.due.add(f); return true; };
      return mine;
    } };
  }
  private readonly due = new Set<Foe>();
  /** those who hang there now */
  get hanging(): Foe[] { return this.on.filter((o) => o.foe.alive && o.foe.line?.held).map((o) => o.foe); }
  /** The last cut of a run: off the nearer side, or the one he was struck to */
  private thrown(foe: Foe): void {
    const o = this.on.find((q) => q.foe === foe);
    if (!o || foe.line?.held) return;
    const { roof } = this, l = roof.local(foe.pos), a = roof.local({ x: foe.pos.x + foe.vel.x, y: foe.pos.y, z: foe.pos.z + foe.vel.z }), vx = a.x - l.x;
    o.side = Math.abs(l.x) > 0.5 ? Math.sign(l.x) : Math.abs(vx) > 0.6 ? Math.sign(vx) : Math.sign(l.x) || 1;
    const gap = roof.hx - l.x * o.side, g = FOES.gravity;
    let out = gap + LINES.beyond, lift: number = LINES.lift, air = (2 * lift) / g;
    if (roof.rail && gap > 0) {
      // Cross the rail at fraction u of the flight. A long throw goes
      // further past it so he clears it without hitting the overhead cable.
      // At that point y = 2 * v² * u * (1-u) / g. Gravity acts before
      // movement each tick, costing half a tick of ascent.
      out = Math.max(out, gap * 1.5);
      const u = Math.max(.22, (gap - roof.rail.in) / out);
      const v = Math.sqrt((roof.rail.high + roof.rail.tube + .09) * g / (2 * u * (1 - u)));
      lift = v + .5 * g * DT;
      air = 2 * v / g;
    }
    const to = roof.point(l.x + o.side * (out / air), l.z + clamp(a.z - l.z, -2.4, 2.4));
    foe.hurl(to.x - foe.pos.x, to.z - foe.pos.z, lift);
    this.emit({ type: 'over', foe, at: to });
  }
  tick(): void {
    for (const f of this.due) if (!this.fight.holds(f)) {
      // (a finisher has him by the collar until it is over: here it lets go of him as it lands)
      const a = this.fight.fighter.act;
      if (a?.kill === f) { if (a.t < LET) continue; a.kill = undefined; }
      this.due.delete(f); f.hurl(0, 0, LINES.lift);
    }
    for (const o of this.on) {
      const { foe } = o, line = foe.line;
      if (!line || !foe.alive) continue;
      const l = this.roof.local(foe.pos);
      if (!line.held) {
        // his hook runs along the rail with him; the line bends over the edge he goes off
        if (foe.grounded) o.side = Math.sign(l.x) || 1;
        const z = clamp(l.z, 0.4 - this.roof.hz, this.roof.hz - 0.4), { rail } = this.roof;
        // Leave room to put his shoulders inside the pipe as he lands.
        const inset = rail ? rail.in + M.bodyRadius + M.bodySkin + rail.tube : .3;
        Object.assign(line.at, this.roof.point(o.side * (this.roof.hx - inset), z));
        if (rail) {
          const guide = this.roof.point(o.side * (this.roof.hx - rail.in), z);
          guide.y += rail.high + rail.tube + .011;
          line.guide = Object.assign(guide, { inset: rail.in });
        }
      }
      if (line.held) faces(foe, line.at);
      if (line.held !== o.was) { o.was = line.held; this.emit({ type: line.held ? 'taut' : 'up', foe, at: { ...foe.pos } }); }
    }
  }
}

/** whoever hangs has his face to the wall he hangs at */
const faces = (f: Foe, to: Vec): void => { f.facing = Math.atan2(to.x - f.pos.x, to.z - f.pos.z); };

// ---------------------------------------------------------------- a line to a window next door
export class Homes extends Ears {
  readonly on: { foe: Foe; frame: Vec; home: boolean }[] = [];
  /** `keep`: puts a place that is inside a wall out in front of it */
  constructor(readonly fight: Fight, readonly keep?: (p: Vec) => void) { super(); }
  /** `frame`: the floor inside that window, where he ends up */
  clip(foe: Foe, frame: Vec): void { this.on.push({ foe, frame: { ...frame }, home: false }); }
  tick(): void {
    for (const o of this.on) {
      const { foe, frame } = o;
      if (o.home || !foe.alive) continue;
      // (it is as long as the way from there to where the floor left him, and no longer)
      if (!foe.line) { if (!foe.grounded && foe.pos.y < frame.y - 0.6) { foe.line = new SafetyLine({ ...frame }, Math.max(2, Math.hypot(foe.pos.x - frame.x, foe.pos.y - frame.y, foe.pos.z - frame.z)), this.keep); foe.line.swings = 0.25; } continue; }
      if (foe.line.held) { faces(foe, frame); if (!foe.act) foe.hold(0.5); continue; }
      if (foe.grounded && flat(foe.pos, frame) < 0.6) { o.home = true; foe.line = null; foe.hold(1e6); this.emit({ type: 'home', foe, at: { ...foe.pos } }); }
    }
  }
}

// ---------------------------------------------------------------- he on a line
/** what has him in place of his own legs (Carrier.tied): the line of his harness */
export interface Tied { /** it holds him now */ readonly has: boolean; tick(h: Carrier, c: Controls, look: Look): void }

/** A straight path along a cliff: `at` its middle on the inner side, `along` and `out` units, how long each way, how wide */
export interface Ledge { at: Vec; along: Vec; out: Vec; half: number; wide: number }

export class Shared extends Ears implements Tied {
  has = false;
  /** he: seconds down there; how far up again, 0 to 1 */
  t = 0; up = 0;
  /** she hangs; and how long they have both hung there */
  over = false; both = 0;
  /** she goes with him the next time he goes over (Stage 3: "He lets go of the last plank, and she comes with him") */
  comes = false;
  foe: Foe | null = null; private body: Grip | null = null;
  /** how often each went over */
  mine = 0; hers = 0;
  private a = 0; private v = 0; private edge = 0; private long = 0; private speed = 0; private asked = false; private braceT = 0; private wasIn = 0;
  constructor(readonly fight: Fight, readonly hero: Carrier, readonly path: Ledge) { super(); hero.tied = this; }

  /** along the path, and out from the wall */
  rel(p: Vec): { s: number; o: number } { const { at, along, out } = this.path, x = p.x - at.x, z = p.z - at.z; return { s: x * along.x + z * along.z, o: x * out.x + z * out.z }; }
  spot(s: number, o: number, y = 0): Vec { const { at, along, out } = this.path; return { x: at.x + along.x * s + out.x * o, y: at.y + y, z: at.z + along.z * s + out.z * o }; }
  /** she holds him with both hands: the best opening there is */
  get braced(): boolean { return this.has || this.braceT > 0; }
  /** where the rope bends over the edge, for whoever hangs */
  get bends(): Vec { return this.spot(this.edge, this.path.wide); }

  /** Her kind, on this rope: her own mind, unless the rope has her */
  wants(kind: OwnKind): OwnKind {
    return { ...kind, elite: true, mind: (f, b) => {
      this.foe = f; this.body = b;
      const own = kind.mind(f, b), mine = Object.create(own) as Mind;
      mine.struck = (blow, blocked) => {
        own.struck?.(blow, blocked);
        // a heavy one, near the edge: over she goes
        if (blow.heavy && !blocked && !this.has && !this.over && this.path.wide - this.rel(f.pos).o < LINES.near) this.sends();
      };
      // (nobody cuts at somebody who is already on her way down)
      mine.blow = (blow) => (this.over ? { amount: 0, poise: 0, knock: 0, blocked: true } : own.blow?.(blow) ?? null);
      // no cut is the end of her: the last of a run, or a finisher, sends her over
      mine.last = (blow) => { if (blow.finish || blow.heavy) this.dueAt = this.fight.time + (blow.finish ? 0.3 : 0.05); return true; };
      return mine;
    } };
  }
  /** off the edge with her (his heavy cut; the Pull; or he took her along) */
  sends(): void {
    const { foe: f, body: b, path } = this;
    if (!f || !b || this.over || !f.alive) return;
    b.drop(); b.enter('air');
    b.shove(path.out.x * 3.6, path.out.z * 3.6, 3.2);
    this.over = true; this.hers++; this.overT = 0; this.braceT = 0;
    f.line = new SafetyLine(this.spot(this.rel(f.pos).s, path.wide - 0.35), LINES.drop + 0.35, (p) => { const o = this.rel(p).o, least = path.wide + 0.42; if (o < least) { p.x += path.out.x * (least - o); p.z += path.out.z * (least - o); } });
    f.line.swings = 0.6;
    this.emit({ type: 'over', foe: f, at: { ...f.pos } });
  }
  private dueAt = Infinity;
  overT = 0; private herTaut = false;

  /** before his own tick, from the Carrier: the rope takes him when it has run out */
  tick(h: Carrier, c: Controls, look: Look): void {
    const { path } = this, p = h.pos;
    this.t += DT;
    // the wall is at his face: the stick swings him along it, whichever way he looks at it from
    const along = Math.cos(look.yaw) * path.along.x - Math.sin(look.yaw) * path.along.z, want = c.move.x * (Math.abs(along) > 0.3 ? Math.sign(along) : 0);
    const L = this.long;
    this.v += (-Math.sin(this.a) * M.gravityDown * 0.55 / L + (this.up ? 0 : want * LINES.sway / L)) * DT; this.v *= Math.exp(-(this.up ? 3.5 : 0.7) * DT);
    this.v = clamp(this.v, -LINES.fast / L, LINES.fast / L); this.a = clamp(this.a + this.v * DT, -1.1, 1.1);
    // hand over hand he goes along it too: where he comes up is his
    if (!this.up) this.edge = clamp(this.edge + (want * 1.5 + this.v * L * 0.22) * DT, -path.half + 0.4, path.half - 0.4);
    if (h.dead) this.up = 0;
    if (c.consume('jump')) this.asked = true;
    // (with her beside him nobody goes up by himself unless he means to)
    if (!this.up && this.asked && this.t >= LINES.least) { this.up = 1e-3; this.emit({ type: 'climbs', foe: null, at: { ...p } }); }
    if (this.up) this.up = Math.min(1, this.up + DT / LINES.climb);
    // four pulls, each with a rest at the end of it, and the last one over the edge
    const k = this.up * 4, n = Math.floor(k), e = Math.min(1, (n + clamp((k - n) * 1.7, 0, 1) ** 0.7) / 4), l = L * (1 - Math.min(1, e / 0.9) * 0.72), over = clamp((e - 0.86) / 0.14, 0, 1);
    // the jerk when it held him, and the rope's own give
    const give = 0.16 * Math.exp(-5 * this.t) * Math.sin(this.t * 17), out = path.wide + lerp(0.44, -0.45, over), at = this.spot(this.edge + Math.sin(this.a) * l, out, lerp(-Math.cos(this.a) * l - give, 0.03, over));
    this.speed = (at.y - p.y) / DT;
    h.carry(at, 0); h.vel.x = path.along.x * this.v * l; h.vel.z = path.along.z * this.v * l; h.vel.y = this.speed;
    h.facing = Math.atan2(-path.out.x, -path.out.z);
    h.fall.held(p.y);
    if (this.up < 1) return;
    this.has = false; this.up = 0; this.asked = false; this.braceT = LINES.braced;
    h.teleport(this.spot(this.edge, path.wide - 0.45, 0.02), Math.atan2(-path.out.x, -path.out.z));
    this.emit({ type: 'up', foe: null, at: { ...h.pos } });
  }

  /** once a tick, after the fight's own */
  after(): void {
    const { hero: h, path, foe: f, body: b } = this, r = this.rel(h.pos), under = path.at.y - h.pos.y;
    if (!this.has) {
      if (h.grounded && under < 0.5) this.wasIn = r.s;
      if (r.o > path.wide + 0.1 && under > LINES.hangs - 0.55 && !h.dead) {
        this.has = true; this.t = 0; this.up = 0; this.asked = false; this.mine++;
        this.edge = clamp(lerp(this.wasIn, r.s, 0.5), -path.half + 0.4, path.half - 0.4); this.long = LINES.hangs;
        this.a = clamp(Math.asin(clamp((r.s - this.edge) / this.long, -1, 1)), -0.8, 0.8); this.v = clamp((h.vel.x * path.along.x + h.vel.z * path.along.z) / this.long, -1.6, 1.6);
        h.hangs();
        // (a blow from above waits for ground, and he could not climb until it gave up: the rope ends it)
        this.fight.fighter.plunge = null;
        this.emit({ type: 'taut', foe: null, at: { ...h.pos } });
        if (this.comes) this.sends();
      }
    }
    if (!f || !b) return;
    this.braceT = Math.max(0, this.braceT - DT);
    if (this.fight.time >= this.dueAt && !this.fight.holds(f)) { this.dueAt = Infinity; if (!this.has) this.sends(); }
    // ---- she over
    if (this.over && f.line) {
      this.overT += DT;
      if (f.line.held) faces(f, { x: f.pos.x - this.path.out.x, y: 0, z: f.pos.z - this.path.out.z });
      if (f.line.held && !this.herTaut) { this.herTaut = true; this.emit({ type: 'taut', foe: f, at: { ...f.pos } }); }
      // while they hang side by side, nobody climbs
      f.line.climbs = !this.comes && !this.has;
      if (this.herTaut && !f.line.held && f.grounded) { this.over = this.herTaut = false; f.line = null; f.hold(0.35); this.emit({ type: 'up', foe: f, at: { ...f.pos } }); }
      else if (this.herTaut) f.hold(0.4);
      // (she came down on the path after all)
      else if (f.grounded && this.overT > 0.7) { this.over = false; f.line = null; }
    }
    this.both = this.has && this.over && this.herTaut ? this.both + DT : 0;
    // ---- the other one is dragged to the edge
    if (this.has && !this.over && f.alive) {
      const q = this.rel(f.pos), ds = this.edge - q.s, dq = path.wide - 0.55 - q.o, d = Math.hypot(ds, dq);
      f.hold(0.3); b.face(this.spot(q.s, -4), 9);
      if (d > 0.7 && this.t < 1.2) { const v = Math.min(LINES.drag, d * 9); b.shove((path.along.x * ds + path.out.x * dq) / d * v, (path.along.z * ds + path.out.z * dq) / d * v); }
    } else if (this.braceT > 0) f.hold(0.2);
    if (this.over && !this.has && h.grounded) {
      const o = path.wide - 0.5, at = this.rel(f.line!.at).s, ds = at - r.s, dq = o - r.o, d = Math.hypot(ds, dq);
      if (this.overT < 0.9 && d > 0.5) { const v = Math.min(LINES.drag, d * 8); h.drive((path.along.x * ds + path.out.x * dq) / d * v, (path.along.z * ds + path.out.z * dq) / d * v); }
      // her weight is on his harness: a few steps, and no more
      else if (Math.abs(ds) > 2.2) h.drive(path.along.x * Math.sign(ds) * 1.5, path.along.z * Math.sign(ds) * 1.5);
    }
  }
  /** The line comes off him. Whoever still hangs on it has no ledge in his hands: he falls from there as from any other place */
  end(): void { const { hero: h } = this; if (h.tied !== this) return; h.tied = null; if (this.has) { this.has = false; h.teleport(h.pos, h.facing); h.grounded = false; } }
}
