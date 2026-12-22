// The second forms, each in its lesson's place when he has put it there (school.ts). The Sink is the Stop's, and in stop.ts.
import { RULES, WEAPONS, type Move } from '../../combat/data';
import type { Tell } from '../../combat/events';
import type { Shot } from '../../combat/shots';
import type { Foe } from '../../foes/foe';
import { M } from '../../metrics';
import { DT, mindOf, type Art, type Moves, type Press } from '../moves';
import { free } from '../ground';
import { FEINT } from './false-cut';
import { Round } from './round';

export const SHORT = {
  move: { id: 'short', wind: 0.07, active: 0.06, next: 0.3, end: 0.44, reach: 1.3, arc: 140, mul: 0.7, poise: 3, lunge: 0, knock: 0, stop: 6, heavy: true } as Move,
  /** touching: this near (m, to their skin). How fast it sends them back (m/s), and how long nothing guards them (s) */
  near: 0.95, back: 15, open: 0.9,
} as const;
/** The Short (Chow, of the Inch): no room for a blade, so he strikes with the other end of it */
export class Short implements Art {
  readonly id = 'short'; readonly button = 'attack';
  private run: { act: object; foe: Foe } | null = null;
  constructor(private readonly m: Moves) {}
  private get foe(): Foe | null { return this.m.pick(-1, SHORT.near, null, 1.6); }
  chance(): boolean { return this.m.ready && this.foe !== null; }
  hands(p: Press): void {
    const { fighter: f } = this.m.fight;
    if (!this.m.knows.does('short') || !this.m.ready || f.finish || f.counter > 0) return;
    const foe = this.foe;
    if (!foe || !this.m.lightly(p.c)) return;
    this.m.swing(SHORT.move, this.m.to(foe).yaw);
    this.run = { act: f.act!, foe };
    this.m.did('short', foe);
  }
  after(): void {
    const r = this.run, a = this.m.fight.fighter.act;
    if (!r) return;
    if (a !== r.act) { this.run = null; return; }
    if (!a!.hit.has(r.foe)) return;
    this.run = null;
    const { foe } = r, { yaw } = this.m.to(foe);
    if (!foe.open) return;
    if (!foe.broken) foe.reel(SHORT.open, true);
    mindOf(foe).bared?.(SHORT.open);
    if (!mindOf(foe).rooted) { foe.vel.x = Math.sin(yaw) * SHORT.back; foe.vel.z = Math.cos(yaw) * SHORT.back; }
  }
}

export const TOSS = {
  /** his blade follows it, and strikes nobody */
  move: { id: 'tossed', wind: 0.06, active: 0.07, next: 0.24, end: 0.4, reach: 0, arc: 0, mul: 0, poise: 0, lunge: 0, knock: 0, stop: 0 } as Move,
  /** how long the thing stays on his blade (s), how far it goes and how fast (m, m/s) */ keeps: 0.4, far: 30, speed: 38, /** and it leans to somebody this near its way (rad) */ aim: 0.45 } as const;
/** The Toss (Szeto, of the Turn): a thing thrown at him stays on the flat of the blade for a moment, and goes the way he leans */
export class Toss implements Art {
  readonly id = 'toss'; readonly button = 'parry';
  private stick: number | null = null;
  held: { shot: Shot; speed: number; left: number; from: Foe; stick: number | null } | null = null;
  constructor(private readonly m: Moves) { m.fight.on((e) => { if (e.type === 'parry' && !e.near && e.tell.attack.strike === 'shot' && m.knows.does('toss')) this.catches(e.tell.foe); }); }
  chance(): boolean { return this.held !== null; }
  /** The fighter sends it straight back in the same moment that he meets it (Fighter.turned). That one shot is stopped as it leaves: a tick later it is a metre off, and he is held by the parry for two */
  private catches(from: Foe): void {
    const { shots } = this.m.fight, own = shots as { fire?: typeof shots.fire };
    own.fire = (s) => {
      delete own.fire;
      const shot = shots.fire(s);
      if (s.by === 'hero') { this.held = { shot, speed: shot.speed, left: TOSS.keeps, from, stick: this.stick }; shot.speed = 0; }
      return shot;
    };
  }
  hands(p: Press): void {
    const o = this.held, { fight } = this.m;
    this.stick = p.stick;
    if (!o) return;
    if (!fight.shots.live.includes(o.shot)) { this.held = null; return; }
    if (p.stick === null) o.stick = null;
    // (a stick he was already holding is his walk: it counts when the thing has lain there a moment)
    const leans = p.stick !== null && (o.stick === null || o.left < TOSS.keeps - 0.2);
    if (!leans) { if ((o.left -= DT) <= 0) { o.shot.speed = o.speed; this.held = null; } return; }
    this.held = null;
    const s = o.shot, yaw = p.stick!, foe = this.m.pick(0, TOSS.far, yaw, TOSS.aim), c = foe?.chest, d = c ? { x: c.x - s.p.x, y: c.y - s.p.y, z: c.z - s.p.z } : { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) }, l = Math.hypot(d.x, d.y, d.z) || 1;
    s.d = { x: d.x / l, y: d.y / l, z: d.z / l }; s.speed = TOSS.speed; s.far = s.went + TOSS.far;
    const flat = Math.hypot(d.x, d.z) || 1;
    s.onFoe = (f, at) => { mindOf(f).bared?.(0.8); fight.fighter.land(f, { weapon: 'crossbow', move: 'tossed', base: WEAPONS.jian.base, mul: 2.6, poise: 5, knock: 5, heavy: true, stop: 7, dx: d.x / flat, dz: d.z / flat, at }); };
    fight.fighter.parrying = 0; this.m.swing(TOSS.move, yaw);
    for (const f of fight.foes) fight.fighter.act!.hit.add(f);
    this.m.did('toss', foe);
  }
}

export const JOINT = {
  move: { id: 'joint', wind: 0.12, active: 0.06, next: 0.36, end: 0.52, reach: 2.6, arc: 60, mul: 2.6, poise: 4, lunge: 1.8, knock: 0, stop: 8 } as Move,
  /** how long after a heavy one has gone by (s), and how long the plate stands open (s) */
  within: 0.9, open: 1.2,
} as const;
/** The Joint (Kwok, of the Break): behind a heavy blow that missed there is an arm stretched out, and no plate goes over an elbow */
export class Joint implements Art {
  readonly id = 'joint'; readonly button = 'attack';
  private missed: { foe: Foe; until: number } | null = null;
  constructor(private readonly m: Moves) {
    m.fight.on((e) => {
      if (e.type === 'strike' && e.tell.attack.heavy && e.tell.attack.mul > 0) this.missed = { foe: e.tell.foe, until: m.fight.time + JOINT.within };
      if (e.type === 'hurt' && e.tell.foe === this.missed?.foe) this.missed = null;
    });
  }
  private get foe(): Foe | null { const o = this.missed; return o?.foe.open && this.m.fight.time < o.until && this.m.to(o.foe).gap < JOINT.move.reach + 0.8 ? o.foe : null; }
  chance(): boolean { return this.m.ready && this.foe !== null; }
  hands(p: Press): void {
    const foe = this.foe;
    if (!foe || !this.m.ready || this.m.fight.fighter.finish || !this.m.knows.does('joint') || !this.m.lightly(p.c)) return;
    this.missed = null;
    foe.crack(JOINT.open); mindOf(foe).bared?.(JOINT.open);
    this.m.swing(JOINT.move, this.m.to(foe).yaw, Math.max(0, Math.min(JOINT.move.lunge, this.m.to(foe).gap - 1.3)));
    this.m.did('joint', foe);
  }
}

export const HALF = { /** how long before the blow (s), and how near (m) */ before: 0.4, near: 3.8, step: { by: 0.75, secs: 0.17, near: 1.7 }, /** how long they stand there, their blow spent on nothing (s) */ open: 0.55 } as const;
/** The Half Step (Yeung, of the Slide): not away from it. It goes by at a hand's breadth, a low one too, and he is still there */
export class HalfStep implements Art {
  readonly id = 'half-step'; readonly button = 'dodge';
  readonly round: Round;
  constructor(private readonly m: Moves) { this.round = new Round(m); }
  get busy(): boolean { return this.round.busy; }
  private get blow(): Tell | null { return this.m.coming((t, left) => left > 0 && left < HALF.before && t.attack.strike !== 'shot' && this.m.to(t.foe).d < HALF.near); }
  /** (out of a cut of his own as well, but for the part of it that he cannot take back) */
  private get free(): boolean {
    const { hero: h, fighter: f } = this.m.fight, a = f.act;
    return f.alive && h.st === 'move' && h.grounded && !f.floored && !f.plunge && !f.paired && h.stamina >= h.dodgeCost / 2 && !(a?.move.commit && a.t >= a.move.commit[0] && a.t < a.move.commit[1]);
  }
  chance(): boolean { return this.free && this.blow !== null; }
  hands(p: Press): void {
    if (this.round.busy) return this.round.hands();
    const { hero: h } = this.m.fight;
    if (!this.m.knows.does('half-step') || !this.free) return;
    const tell = this.blow, by = tell && this.round.way(tell.foe, HALF.step, p.stick);
    if (!tell || by === null || !this.m.pressed(p.c, 'dodge')) return;
    h.stamina -= h.dodgeCost / 2;
    this.round.go(tell.foe, tell, by, HALF.step, () => { this.m.did('half-step', tell.foe); });
    this.tell = tell;
  }
  private tell: Tell | null = null;
  after(): void { this.round.after(); const t = this.tell; if (t && (t.struck || t.cancelled)) { this.tell = null; if (t.struck && t.foe.open) { mindOf(t.foe).under?.(); mindOf(t.foe).bared?.(HALF.open); } } }
  meets(tell: Tell): boolean { return this.round.meets(tell); }
}

export const SWERVE = { step: { by: 1.5, secs: 0.24, near: 1.6 }, /** from how near (m, to their skin), and how long they look where he was (s) */ near: 3.6, open: 0.9 } as const;
/** The Swerve (Tsui, of the False Cut): the heavy blow that somebody waits for never comes, and neither does he. He goes round, and what they had ready goes past */
export class Swerve implements Art {
  readonly id = 'swerve'; readonly button = 'dodge';
  readonly round: Round;
  constructor(private readonly m: Moves) { this.round = new Round(m); }
  get busy(): boolean { return this.round.busy; }
  private get lie(): boolean { const f = this.m.fight.fighter, a = f.act; return !!a && !a.kill && !a.grab && (a.move === WEAPONS[f.melee].heavy || a.move.id === 'launch') && a.t < (a.move.commit?.[0] ?? a.move.wind); }
  private get foe(): Foe | null { return this.m.pick(0, SWERVE.near, this.m.fight.fighter.act?.yaw ?? null, 1); }
  chance(): boolean { const f = this.foe; return !!f && (f.guarding || !!f.mind) && this.m.ready; }
  hands(p: Press): void {
    if (this.round.busy) return this.round.hands();
    if (!this.lie || !this.m.knows.does('swerve')) return;
    const { fight } = this.m, foe = this.foe, by = foe && this.round.way(foe, SWERVE.step, p.stick);
    if (!foe || by === null || !p.c.consume('dodge', 0.12)) return;
    const { hero: h, fighter: f } = fight, eye = { ...f.eye };
    h.stamina = Math.min(M.staminaMax, h.stamina + (f.act!.move.stamina ?? 0) * FEINT.back);
    const tell = this.m.coming((t) => t.foe === foe);
    this.round.go(foe, tell, by, SWERVE.step, () => {
      if (foe.st === 'fight') foe.gape(eye, SWERVE.open);
      mindOf(foe).fooled?.(); mindOf(foe).bared?.(SWERVE.open);
      this.m.did('swerve', foe);
    });
  }
  after(): void { this.round.after(); }
  meets(tell: Tell): boolean { return this.round.meets(tell); }
}

export const RELAY = {
  move: { id: 'relay', wind: 0.2, active: 0.07, next: 0.32, end: 0.5, reach: 2.8, arc: 90, mul: 1.4, poise: 4, lunge: 6.4, knock: 0, stop: 6, heavy: true } as Move,
  /** how far off the other one may be (m, to his skin; an ordinary second cut gets to 4.4), how fast he goes there (m/s), how
   *  far off the stick (rad), so late may the press come (s), and how long that one stands open: he was watching the first (s) */
  far: 7.6, pace: 19, aim: 0.6, late: 0.25, open: 0.9,
} as const;
/** The Relay (the fire watch, of the Change): the second cut is for somebody else, right across the floor, and the third is still the third */
export class Relay implements Art {
  readonly id = 'relay'; readonly button = 'attack';
  private want: Foe | null = null;
  private over: { from: Foe | null; ago: number } | null = null;
  constructor(private readonly m: Moves) {}
  private other(way: number | null, from: Foe | null): Foe | null {
    if (way === null) return null;
    const f = this.m.pick(0, RELAY.far, way, RELAY.aim);
    return f && f !== from ? f : null;
  }
  private get from(): Foe | null { return (this.m.fight.fighter as unknown as { at: { foe: Foe } | null }).at?.foe ?? null; }
  chance(): boolean { return this.over !== null && this.m.fight.foes.some((f) => f.open && f !== this.over!.from && this.m.to(f).gap < RELAY.far); }
  hands(p: Press): void {
    const f = this.m.fight.fighter, a = f.act;
    if (a?.move.id === 'cut') { if (a.t < a.move.wind) { this.want = null; return; } this.over = { from: this.from, ago: 0 }; }
    else if (a || !this.over || (this.over.ago += DT) > RELAY.late) { this.over = null; this.want = null; return; }
    if (!this.m.knows.does('relay')) return;
    if (!this.want) { const o = this.other(p.stick, this.over!.from); if (!o || !this.m.lightly(p.c)) return; this.want = o; }
    if (a && a.t + DT < a.move.next - 1e-6) return;
    const foe = this.want;
    this.want = this.over = null;
    if (!foe.open) return;
    const to = this.m.to(foe);
    const lunge = Math.max(0, Math.min(RELAY.move.lunge, to.gap - 1.4));
    if (lunge > 0.3 && !free(this.m.fight.phys, this.m.fight.hero.pos, to.yaw, lunge)) return;
    this.m.swing(RELAY.move, to.yaw, lunge);
    const act = f.act!; act.late = Math.max(0, lunge / RELAY.pace - RELAY.move.wind); act.t = -act.late;
    mindOf(foe).bared?.(RELAY.open + act.late);
    (f as unknown as { chain: number }).chain = 2;
    this.m.did('relay', foe);
  }
}

export const STOOP = {
  /** the least height over them (m), how far out for every metre of it, how fast (m/s) and how near is there (m) */
  high: 2, slant: 1.7, speed: 20, there: 1.1,
  mul: 2, perMetre: 0.45, most: 6,
} as const;
/** The Stoop (Fung, of the Drop): out of the open umbrella, point first and on a slant, at the one he looks at. Not from a wall: that is the Drop's */
export class Stoop implements Art {
  readonly id = 'stoop'; readonly button = 'attack';
  run: { foe: Foe; t: number; from: number; /** he has struck, and only has to come down */ struck?: number } | null = null;
  constructor(private readonly m: Moves) {}
  get busy(): boolean { return this.run !== null; }
  private get foe(): Foe | null {
    const { fight } = this.m, { hero: h, fighter } = fight, x = -Math.sin(fight.look.yaw), z = -Math.cos(fight.look.yaw);
    let best: Foe | null = null, bs = Infinity;
    for (const f of fight.foes) {
      const dy = h.pos.y - f.pos.y, dx = f.pos.x - h.pos.x, dz = f.pos.z - h.pos.z, d = Math.hypot(dx, dz);
      if (!f.open || dy < STOOP.high || d > dy * STOOP.slant || (d > 1.5 && dx * x + dz * z < 0) || !fight.clear(fighter.eye, f.chest)) continue;
      const s = d + (d > 0.1 ? 4 * (1 - (dx * x + dz * z) / d) : 0);
      if (s < bs) { bs = s; best = f; }
    }
    return best;
  }
  chance(): boolean { return this.m.fight.hero.st === 'glide' && this.foe !== null; }
  hands(p: Press): void {
    const { fight } = this.m, { hero: h, fighter: f } = fight;
    if (this.run) return this.go(this.run);
    if (h.st !== 'glide' || !f.alive || f.drawn !== 'melee' || !this.m.knows.does('stoop')) return;
    const foe = this.foe;
    if (!foe || !this.m.pressed(p.c, 'attack')) return;
    h.fold(); f.act = null;
    this.run = { foe, t: 0, from: h.pos.y };
    this.m.did('stoop', foe);
    this.go(this.run);
  }
  private go(r: NonNullable<Stoop['run']>): void {
    const { hero: h, fighter: f } = this.m.fight, p = h.pos, q = r.foe.pos, x = q.x - p.x, y = q.y + 0.4 - p.y, z = q.z - p.z, flat = Math.hypot(x, z), l = Math.hypot(x, y, z) || 1;
    r.t += DT;
    // (busy until his feet are down: he may still be holding the button that opens the umbrella)
    if (r.struck !== undefined) { h.drive(0, 0, -9); if (h.grounded || (r.struck += DT) > 0.4) { h.drive(0, 0); this.run = null; } return; }
    if (r.t > 3 || !f.alive || h.st !== 'move' || !r.foe.open) { this.run = null; return; }
    if (flat < STOOP.there && y > -1.6 || h.grounded && r.t > DT * 2) return this.lands(r, flat);
    h.facing = Math.atan2(x, z);
    h.drive((x / l) * STOOP.speed, (z / l) * STOOP.speed, Math.min(-3, (y / l) * STOOP.speed));
  }
  private lands(r: NonNullable<Stoop['run']>, flat: number): void {
    const { fight } = this.m, { hero: h, fighter: f } = fight, fall = Math.max(0, r.from - h.pos.y), { yaw } = this.m.to(r.foe);
    h.drive(0, 0, -2);
    (f as unknown as { landT: number }).landT = RULES.dropEnd;
    const near = flat < STOOP.there + 0.9;
    if (near) f.land(r.foe, { weapon: 'drop', move: 'stoop', base: WEAPONS.jian.base, mul: Math.min(STOOP.most, STOOP.mul + STOOP.perMetre * fall), poise: RULES.dropPoise, knock: 3, heavy: true, stop: RULES.dropStop, dx: Math.sin(yaw), dz: Math.cos(yaw), at: r.foe.chest, drop: true });
    // (the Drop hears this too, and it was not his: he is still in it)
    fight.emit({ type: 'drop_strike', at: { ...h.pos }, height: fall, hits: near ? 1 : 0 });
    r.struck = 0;
  }
}
