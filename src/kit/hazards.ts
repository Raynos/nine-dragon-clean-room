// Floors and walls that hurt (row K5): live rows (M5, M6), steam (M10, M19), hot plates (M10), the arms of a great wheel (M12)
// and glass string (M16). Plain numbers and no renderer: src/kit/hazard-view.ts draws them and makes them heard.
//
//   const all = new Hazards([new Row({ at, hx, hz }), new Steam({ from, dir, len })]);
//   all.tick(M.tick, [heroOf(fight), ...foesOf(fight)]);      once a tick, after the fight's own
//
// The one rule: nothing is ever `on` without having been `warn` first, for as long as its number in `WARNS` says, with a light
// (`lit`) and a sound (`onCue`) both, so that either is enough. They hurt whoever is there, his foes too.
import type { Fight } from '../combat/fight';
import type { Reaction } from '../combat/hurt';
import type { Vec } from '../core/hook';
import { clamp, TAU } from '../core/rng';
import type { Foe } from '../foes/foe';

export type Sort = 'row' | 'steam' | 'plate' | 'wheel' | 'glass';
export type State = 'off' | 'warn' | 'on';
/** the least warning each gives (s) */
export const WARNS: Readonly<Record<Sort, number>> = { row: 1, steam: 1.05, plate: 3, wheel: 1, glass: 1 };
/** shares of full health, and how he takes it. A miss teaches; only a second one on a live row is the end of him (M5) */
export const HARMS = { row: 1 / 3, steam: 0.12, plate: 0.08, wheel: 0.25, glass: 0.05 } as const;

export interface Struck { what: Sort; share: number; dx: number; dz: number; /** thrown this fast, for 0.16 s */ knock: number; how?: Reaction }
export interface Body {
  readonly id: string; readonly pos: Vec; readonly grounded: boolean;
  /** how tall he is just now (m) */
  readonly tall: number;
  /** what does nothing to him: Master Lo's clogs on her own plates */
  readonly spared?: readonly Sort[];
  /** rubber soles: so many mistakes on a live row cost a third of him; the next one is the last */
  boots?: number;
  struck(s: Struck): boolean;
}
export interface Cue { of: Hazard; what: 'warn' | 'knock' | 'on' | 'off' | 'hit' | 'smoke'; at: Vec }
type Say = (what: Cue['what'], at?: Vec) => void;

export abstract class Hazard {
  abstract readonly what: Sort;
  state: State = 'off';
  /** seconds in this state */
  t = 0;
  constructor(readonly at: Vec) {}
  /** 0 to 1: how far its warning has come; 1 while it is on */
  get near(): number { return this.state === 'on' ? 1 : this.state === 'warn' ? clamp(this.t / WARNS[this.what], 0, 1) : 0; }
  /** 0 to 1: how bright its light is now */
  get lit(): number { return this.state === 'off' ? 0 : this.state === 'on' ? 1 : 0.35 + 0.4 * this.near; }
  protected to(s: State, say: Say): void { if (s === this.state) return; this.state = s; this.t = 0; say(s); }
  abstract tick(dt: number, bodies: readonly Body[], say: Say): void;
  /** what it does to somebody there now */
  abstract touches(b: Body): Struck | null;
}

/** on for so long, off for so long, the first warning after `first` */
export interface Beat { on: number; off: number; first?: number }
/** warns, comes on, goes off; by a beat of its own, or when it is told */
abstract class Timed extends Hazard {
  private wait: number;
  constructor(at: Vec, readonly beat: Beat | null) { super(at); this.wait = beat ? beat.first ?? beat.off : Infinity; }
  /** its warning begins now; on after it, for `secs` */
  wake(secs = Infinity): void { this.wait = 0; this.secs = secs; this.dead = false; }
  /** quiet for good, until it is told to come on */
  kill(): void { this.wait = Infinity; this.secs = 0; this.dead = true; }
  private secs = 0; private dead = false;
  protected warned(_t: number, _was: number, _say: Say): void {}
  tick(dt: number, _b: readonly Body[], say: Say): void {
    const was = this.t; this.t += dt;
    if (this.dead) { this.dead = false; this.to('off', say); return; }
    if (this.state === 'off') { if ((this.wait -= dt) <= 1e-9) this.to('warn', say); }
    else if (this.state === 'warn') { this.warned(this.t, was, say); if (this.t >= WARNS[this.what] - 1e-9) this.to('on', say); }
    else if (this.t >= (this.beat?.on ?? this.secs) - 1e-9) { this.wait = this.beat?.off ?? Infinity; this.to('off', say); }
  }
}

/** the frame of a thing that is turned by `yaw`: across it and along it */
const inside = (p: Vec, at: Vec, yaw: number): { x: number; z: number } => { const s = Math.sin(yaw), c = Math.cos(yaw), x = p.x - at.x, z = p.z - at.z; return { x: x * c - z * s, z: x * s + z * c }; };
const outside = (x: number, z: number, yaw: number): { x: number; z: number } => { const s = Math.sin(yaw), c = Math.cos(yaw); return { x: x * c + z * s, z: -x * s + z * c }; };

/** Two bars of a cable room and the floor between their yellow lines. Off the ground he is safe over it. */
export class Row extends Timed {
  readonly what = 'row';
  readonly hx: number; readonly hz: number; readonly yaw: number;
  constructor(o: { at: Vec; hx: number; hz: number; yaw?: number; beat?: Beat }) { super(o.at, o.beat ?? null); this.hx = o.hx; this.hz = o.hz; this.yaw = o.yaw ?? 0; }
  touches(b: Body): Struck | null {
    if (this.state !== 'on' || b.pos.y > this.at.y + 0.25 || b.pos.y < this.at.y - 0.6) return null;
    const p = inside(b.pos, this.at, this.yaw);
    if (Math.abs(p.x) > this.hx || Math.abs(p.z) > this.hz) return null;
    // off it by the nearer line, with a bang
    const ox = this.hx - Math.abs(p.x), oz = this.hz - Math.abs(p.z), w = ox < oz ? outside(Math.sign(p.x) || 1, 0, this.yaw) : outside(0, Math.sign(p.z) || 1, this.yaw);
    return { what: 'row', share: b.boots === 0 ? 1 : HARMS.row, dx: w.x, dz: w.z, knock: clamp((Math.min(ox, oz) + 0.55) / 0.16, 5, 13), how: 'down' };
  }
}

/** A pipe that knocks three times and then blows. */
export class Steam extends Timed {
  readonly what = 'steam';
  readonly dir: Vec; readonly len: number; readonly r: number;
  constructor(o: { from: Vec; dir: Vec; len: number; r?: number; beat?: Beat }) { super(o.from, o.beat ?? null); const l = Math.hypot(o.dir.x, o.dir.y, o.dir.z); this.dir = { x: o.dir.x / l, y: o.dir.y / l, z: o.dir.z / l }; this.len = o.len; this.r = o.r ?? 0.75; }
  protected override warned(t: number, was: number, say: Say): void { for (const k of [0, 0.35, 0.7]) if (was <= k && t > k) say('knock'); }
  /** how wide it is, so far along */
  wide(u: number): number { return this.r * (0.35 + 0.65 * u); }
  touches(b: Body): Struck | null {
    // (it takes a tenth of a second to reach its end)
    if (this.state !== 'on') return null;
    const far = this.len * Math.min(1, this.t / 0.1);
    for (const up of [0.15, 0.5, 0.85]) {
      const x = b.pos.x - this.at.x, y = b.pos.y + b.tall * up - this.at.y, z = b.pos.z - this.at.z, u = x * this.dir.x + y * this.dir.y + z * this.dir.z;
      if (u < 0 || u > far) continue;
      const ox = x - this.dir.x * u, oy = y - this.dir.y * u, oz = z - this.dir.z * u;
      if (Math.hypot(ox, oy, oz) > this.wide(u / this.len) + 0.25) continue;
      // blown along with it; over a grating, off to the side
      const flat = Math.hypot(this.dir.x, this.dir.z), l = Math.hypot(ox, oz) || 1;
      return { what: 'steam', share: HARMS.steam, dx: flat > 0.3 ? this.dir.x / flat : ox / l, dz: flat > 0.3 ? this.dir.z / flat : oz / l, knock: 6, how: 'stagger' };
    }
    return null;
  }
}

/** An iron plate over the flue: black to red to orange in three seconds. Two seconds on an orange one and his boots smoke. */
export class Plate extends Hazard {
  readonly what = 'plate';
  /** 0 black, a half red, 1 orange */
  heat = 0;
  private hot = false;
  private readonly stood = new Map<string, number>();
  static readonly COOLS = 2.4; static readonly SMOKES = 2; static readonly AGAIN = 0.8;
  constructor(readonly o: { at: Vec; hx: number; hz: number }) { super(o.at); }
  light(): void { this.hot = true; }
  cool(): void { this.hot = false; }
  override get near(): number { return this.heat; }
  override get lit(): number { return this.heat; }
  /** 0 to 1 while his soles take it, above 1 while they smoke */
  soles(id: string): number { return (this.stood.get(id) ?? 0) / Plate.SMOKES; }
  tick(dt: number, bodies: readonly Body[], say: Say): void {
    this.t += dt;
    this.heat = clamp(this.heat + (this.hot ? dt / WARNS.plate : -dt / Plate.COOLS), 0, 1);
    this.to(this.heat >= 1 - 1e-9 ? 'on' : this.hot ? 'warn' : 'off', say);
    for (const b of bodies) {
      const was = this.stood.get(b.id) ?? 0, now = Math.max(0, was + (this.state === 'on' && this.under(b) ? dt : -2 * dt));
      if (now > 0) this.stood.set(b.id, now); else this.stood.delete(b.id);
      if (was < Plate.SMOKES * 0.6 && now >= Plate.SMOKES * 0.6 && !b.spared?.includes('plate')) say('smoke', b.pos);
    }
  }
  under(b: Body): boolean { return b.grounded && Math.abs(b.pos.y - this.at.y) < 0.4 && Math.abs(b.pos.x - this.at.x) <= this.o.hx && Math.abs(b.pos.z - this.at.z) <= this.o.hz; }
  touches(b: Body): Struck | null {
    const t = this.stood.get(b.id) ?? 0;
    if (t < Plate.SMOKES || !this.under(b)) return null;
    this.stood.set(b.id, Plate.SMOKES - Plate.AGAIN);
    return { what: 'plate', share: HARMS.plate, dx: 0, dz: 0, knock: 0, how: 'flinch' };
  }
}

/** A great wheel whose arms come down through a gap in the walkway, one after another. `yaw`: the way the walkway goes. */
export class Wheel extends Hazard {
  readonly what = 'wheel';
  turn = 0;
  readonly thick = 0.4; readonly arm = 0.35;
  /** `at` is where it crosses the walkway, at the height of the walkway; its hub is `up` over that and `aside` */
  constructor(readonly o: { at: Vec; yaw: number; up: number; aside: number; r: number; arms: number; /** seconds between two arms */ every: number; from?: number }) { super(o.at); this.turn = (o.from ?? 0) * (TAU / o.arms); }
  get hub(): Vec { const w = outside(this.o.aside, 0, this.o.yaw); return { x: this.at.x + w.x, y: this.at.y + this.o.up, z: this.at.z + w.z }; }
  private get speed(): number { return TAU / this.o.arms / this.o.every; }
  /** the way from the hub to a man's middle on the walkway */
  private get cross(): number { return Math.atan2(0.9 - this.o.up, -this.o.aside); }
  /** seconds until the next arm is there; below 0: it is just past */
  get next(): number {
    const gap = TAU / this.o.arms, off = (((this.cross - this.turn) % gap) + gap) % gap;
    return (off > gap - this.wide ? off - gap : off) / this.speed;
  }
  /** the angle an arm and a man take up together */
  private get wide(): number { return (this.arm + 0.3) / Math.hypot(this.o.up - 0.9, this.o.aside); }
  tick(dt: number, _b: readonly Body[], say: Say): void {
    this.t += dt; this.turn = (this.turn + this.speed * dt) % TAU;
    const n = this.next, w = this.wide / this.speed;
    // (`warn` a second and the arm's own width before it: the lamp blinks)
    this.to(n <= w ? 'on' : n <= w + WARNS.wheel ? 'warn' : 'off', say);
  }
  touches(b: Body): Struck | null {
    if (this.state !== 'on') return null;
    const p = inside(b.pos, this.at, this.o.yaw);
    if (Math.abs(p.z) > this.thick + 0.28) return null;
    // his height against the arm, in the wheel's own plane
    for (let k = 0; k < this.o.arms; k++) {
      const a = this.turn + (k * TAU) / this.o.arms, ex = Math.cos(a), ey = Math.sin(a);
      for (const up of [0.2, 0.5, 0.85]) {
        const x = p.x - this.o.aside, y = b.pos.y + b.tall * up - this.at.y - this.o.up, u = clamp(x * ex + y * ey, 0, this.o.r);
        if (u > 0.5 && Math.hypot(x - ex * u, y - ey * u) < this.arm + 0.28) {
          // out of the gap on the side he came in by, never through it
          const w = outside(0, Math.sign(p.z) || 1, this.o.yaw);
          return { what: 'wheel', share: HARMS.wheel, dx: w.x, dz: w.z, knock: 7, how: 'down' };
        }
      }
    }
    return null;
  }
}

/** A string coated in glass, from a post up to a kite. It swings over the ridge when the kite leans; it takes little, and it interrupts. */
export class Glass extends Timed {
  readonly what = 'glass';
  private readonly cut = new Set<string>();
  /** from `a` to `b`, and `by` how far it goes in one swing; back again the next time. `over`: in so many seconds */
  constructor(readonly o: { a: Vec; b: Vec; by: Vec; over?: number; every?: number; first?: number }) {
    const over = o.over ?? 1.1, every = o.every ?? 10;
    super(o.a, { on: over, off: Math.max(0.2, every - over - WARNS.glass), first: o.first });
  }
  private back = false;
  /** 0 to 1: how far over it is */
  get along(): number { const u = this.state === 'on' ? clamp(this.t / this.beat!.on, 0, 1) : 0, k = u * u * (3 - 2 * u); return this.back ? 1 - k : k; }
  /** the way the kite leans: -1 to 1, and it leans before the string comes */
  get lean(): number { const k = this.state === 'warn' ? this.near : this.state === 'on' ? 1 : Math.max(0, 1 - this.t); return this.back ? -k : k; }
  /** its two ends now */
  get ends(): [Vec, Vec] { const { a, b, by } = this.o, k = this.along, on = (p: Vec): Vec => ({ x: p.x + by.x * k, y: p.y + by.y * k, z: p.z + by.z * k }); return [on(a), on(b)]; }
  protected override to(s: State, say: Say): void { if (s === 'off' && this.state === 'on') { this.back = !this.back; this.cut.clear(); } super.to(s, say); }
  touches(b: Body): Struck | null {
    if (this.state !== 'on' || this.cut.has(b.id)) return null;
    const [p, q] = this.ends, dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, l2 = dx * dx + dz * dz || 1, u = clamp(((b.pos.x - p.x) * dx + (b.pos.z - p.z) * dz) / l2, 0, 1);
    const y = p.y + dy * u - b.pos.y;
    if (y < 0.05 || y > b.tall || Math.hypot(p.x + dx * u - b.pos.x, p.z + dz * u - b.pos.z) > 0.34) return null;
    this.cut.add(b.id);
    const l = Math.hypot(this.o.by.x, this.o.by.z) || 1, s = this.back ? -1 : 1;
    return { what: 'glass', share: HARMS.glass, dx: (s * this.o.by.x) / l, dz: (s * this.o.by.z) / l, knock: 0, how: 'stagger' };
  }
}

export class Hazards {
  private ears: ((c: Cue) => void)[] = [];
  constructor(readonly all: Hazard[]) {}
  onCue(f: (c: Cue) => void): void { this.ears.push(f); }
  tick(dt: number, bodies: readonly Body[]): void {
    for (const h of this.all) {
      const say: Say = (what, at = h.at) => { for (const f of this.ears) f({ of: h, what, at }); };
      h.tick(dt, bodies, say);
      for (const b of bodies) {
        if (b.spared?.includes(h.what)) continue;
        const s = h.touches(b);
        if (!s || !b.struck(s)) continue;
        if (h.what === 'row' && b.boots) b.boots--;
        say('hit', { ...b.pos });
      }
    }
  }
}

/** Ren Tao in a fight. `boots`: Kang's, with rubber soles (M5) */
export function heroOf(fight: Fight, boots?: number): Body {
  const h = fight.hero;
  return { id: 'tao', get pos() { return h.pos; }, get grounded() { return h.grounded; }, get tall() { return fight.fighter.floored ? 0.5 : 1.75; }, boots,
    struck: (s) => fight.fighter.scathe(s.what, s.share, { x: s.dx, y: 0, z: s.dz }, s.knock, s.how) };
}
const theirs = new WeakMap<Foe, Body & { until: number }>();
/** Whoever fights him: put them where it comes out (M19). The same half second of mercy as his. */
export function foesOf(fight: Fight, spared?: (f: Foe) => readonly Sort[] | undefined): Body[] {
  return fight.foes.filter((f) => f.alive && !f.gone).map((f) => {
    let b = theirs.get(f);
    if (!b) {
      const own = { id: `foe-${f.id}`, get pos() { return f.pos; }, get grounded() { return f.grounded; }, get tall() { return f.st === 'down' || f.st === 'fallen' ? 0.5 : 1.75; }, until: 0, spared: spared?.(f),
        struck(s: Struck) {
          if (fight.time < own.until) return false;
          own.until = fight.time + 0.5;
          const down = s.how === 'down';
          f.hit({ amount: Math.max(1, Math.round(f.maxHp * s.share)), poise: down ? 4 : s.how === 'stagger' ? 3 : 0, knock: s.knock, heavy: down, dx: s.dx, dz: s.dz });
          return true;
        } };
      theirs.set(f, b = own);
    }
    return b;
  });
}
