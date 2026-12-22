// K4a, what he has to do without: his sword (M8), half of it (M10), or an arm (M14). It lies between his buttons and the
// fight, on top of whatever the bosses taught him: what he cannot do, the press for it does nothing. Air is src/kit/air.ts.
// A mission says `less.throws(to)`, `less.snaps()`, `less.numbs('left')` or `less.falls()`, and this does the rest.
import type { Look } from '../actors/mover';
import { WEAPONS, type Melee, type Move } from '../combat/data';
import type { Tell } from '../combat/events';
import type { Fight } from '../combat/fight';
import type { FightControls } from '../combat/fighter';
import type { Action } from '../core/input';
import type { Vec } from '../core/hook';
import { angDiff, clamp } from '../core/rng';
import type { Foe } from '../foes/foe';
import type { Mind, OwnKind } from '../foes/mind';
import { M } from '../metrics';
import type { MoveLayer } from '../moves/layer';

const DT = M.tick;
export type Side = 'left' | 'right';

export const LESS = {
  /** half a sword's reach, against the whole one's (M10) */
  half: 0.5,
  /** the needle: from the jab until the arm hangs, and from the first feeling at the shoulder until the fingers have it (s) */
  over: 2.5, wakes: 8,
  /** one arm does the work of two: from here on the point sinks, and here it is as low as it gets (s) */
  sinks: 60, sunk: 120, slower: 0.4, weaker: 0.25,
  /** He can ward what comes from his good side, from straight ahead (a little past it) to behind that shoulder (rad) */
  past: 0.12, round: 2.1,
  /** the sword is in the air for so long, falling from a dead hand, and time drags for this much of that (s) */
  falls: 0.9, drag: 0.35,
  /** across the yard; how near he must come to have it again (m) */
  flies: 0.8, takes: 0.9, skids: 2.4,
  /** the one who goes for the dead side: how far round, how far off (rad, m), and for how long he will try (s) */
  sidesTo: 0.95, sidesAt: 2.3, sidesFor: 2.6, /** ... and up to so long before her blow lands (s) */ sidesLast: 0.3,
};

/** In place of the weapon he has drawn (combat/fighter.ts, `instead`) */
export interface Instead extends Melee { counter?: Move; /** nothing in his hands: he ends nobody with the sword he hasn't got */ bare?: boolean }

const hit = (id: string, wind: number, reach: number, mul: number, poise: number, knock: number): Move => ({ id, wind, active: 0.06, next: wind + 0.14, end: wind + 0.3, reach, arc: 80, mul, poise, lunge: 1.4, knock, stop: 3 });
/** his hands: quick, short, hard on the balance and light on the man */
export const HANDS: Instead = {
  ...WEAPONS.butterfly, bare: true,
  lights: [hit('jab', 0.1, 1.35, 0.7, 0.8, 1.4), hit('cross', 0.12, 1.35, 0.85, 1, 2), hit('elbow', 0.16, 1.2, 1.3, 1.8, 3.6)],
  heavy: { ...hit('kick', 0.3, 1.7, 1.6, 4, 8), next: 0.62, end: 0.72, heavy: true, stamina: 18, stop: 7 },
};
const cut = (m: Move, k: number): Move => ({ ...m, reach: m.reach * k });
const COUNTS: Move = { id: 'counter', wind: 0.12, active: 0.09, next: 0.42, end: 0.56, reach: 3, arc: 130, mul: 2, poise: 4, lunge: 3, knock: 7, stop: 9, heavy: true };
export const HALF: Instead = { ...WEAPONS.jian, lights: WEAPONS.jian.lights.map((m) => cut(m, LESS.half)), heavy: cut(WEAPONS.jian.heavy, LESS.half), counter: cut(COUNTS, LESS.half) };
/** the cut that goes on in the other hand */
export const CATCH: Move = { id: 'catch', wind: 0.1, active: 0.1, next: 0.5, end: 0.7, reach: 3, arc: 150, mul: 2.6, poise: 8, lunge: 2.4, knock: 2, stop: 10, heavy: true };

/** the same blade in one tired hand: `k` 0 fresh, 1 the point on the floor */
const tired = (w: Instead, k: number): Instead => {
  const m = (x: Move): Move => ({ ...x, wind: x.wind * (1 + LESS.slower * k), next: x.next + x.wind * LESS.slower * k, end: x.end + x.wind * LESS.slower * k, mul: x.mul * (1 - LESS.weaker * k) });
  return { ...w, lights: w.lights.map(m), heavy: m(w.heavy) };
};

export type LessEvent =
  | { type: 'thrown'; to: Vec } | { type: 'has' } | { type: 'snapped' }
  | { type: 'numb' | 'wakes' | 'back'; side: Side }
  /** a blow came in on the dead side, where nothing could meet it */
  | { type: 'openSide'; foe: Foe }
  | { type: 'falling' } | { type: 'caught'; foe: Foe | null } | { type: 'dropped' };

const never = (c: FightControls, no: (a: Action) => boolean, held: (a: Action) => number = (a) => c.heldFor(a)): FightControls => ({
  move: c.move, isHeld: (a) => !no(a) && c.isHeld(a), heldFor: (a) => (no(a) ? 0 : held(a)), consume: (a, b) => !no(a) && c.consume(a, b),
});
/** what takes two hands, or the left one */
const TWO = new Set<string>(['heavy', 'grapple', 'aim', 'holster', 'nextRanged', 'nextMelee']);
/** what takes the sword */
const STEEL = new Set<string>(['parry', 'holster', 'nextRanged', 'nextMelee', 'aim']);

export class Less implements MoveLayer {
  /** which hand has it, how much of it there is, and where it lies when he hasn't got it */
  hand: Side = 'right'; blade: 'whole' | 'half' = 'whole'; lies: Vec | null = null;
  /** through the air on its way there: 0 to 1, and from where */
  flight: { from: Vec; to: Vec; t: number } | null = null;
  /** 0 his own, 1 hanging */
  readonly dead: Record<Side, number> = { left: 0, right: 0 };
  /** s with one arm */
  alone = 0;
  /** s until it is on the floor; null: nothing is falling */
  falling: number | null = null;
  private readonly to: Record<Side, 0 | 1> = { left: 0, right: 0 };
  private warded = false; private face = 0; private stick: number | null = null;
  private readonly ears: ((e: LessEvent) => void)[] = [];
  readonly inner: MoveLayer | null;

  constructor(readonly fight: Fight) { this.inner = fight.moves; fight.moves = this; }
  onEvent(f: (e: LessEvent) => void): void { this.ears.push(f); }
  private emit(e: LessEvent): void { for (const f of this.ears) f(e); }
  /** he is whole again, or the mission is over */
  end(): void { this.fight.fighter.instead = null; if (this.fight.moves === this) this.fight.moves = this.inner; }

  // ---------------------------------------------------------------- what is done to him
  get armed(): boolean { return this.lies === null && this.flight === null && this.falling === null; }
  /** out of his hand and across the yard */
  throws(to: Vec): void {
    const p = this.fight.hero.pos, f = this.fight.fighter;
    f.act = null; f.counter = 0; f.parrying = 0;
    this.flight = { from: { x: p.x, y: p.y + 1.1, z: p.z }, to: { ...to }, t: 0 };
    this.emit({ type: 'thrown', to });
  }
  snaps(): void { this.blade = 'half'; this.fight.freeze(9); this.emit({ type: 'snapped' }); }
  /** the feeling goes first and then the strength */
  numbs(side: Side): void { this.to[side] = 1; this.alone = 0; this.emit({ type: 'numb', side }); }
  /** back again, from the shoulder down */
  wakes(side: Side): void { this.to[side] = 0; this.emit({ type: 'wakes', side }); }
  /** That hand opens in the middle of whatever he does. The other one may be under it (M14, the Change) */
  falls(): void {
    this.dead[this.hand] = 1; this.to[this.hand] = 1; this.falling = LESS.falls;
    this.fight.fighter.parrying = 0; this.fight.slow(LESS.drag, LESS.falls);
    this.emit({ type: 'falling' });
  }

  gone(side: Side): boolean { return this.dead[side] > 0.5; }
  /** the side with nothing on it, or null */
  get open(): Side | null { return this.gone('left') ? 'left' : this.gone('right') ? 'right' : null; }
  /** how far the point has sunk, 0 to 1 */
  get sunk(): number { return this.open ? clamp((this.alone - LESS.sinks) / (LESS.sunk - LESS.sinks), 0, 1) : 0; }
  get offer(): { text: string; press: Action } | null { return this.falling === null ? null : { text: 'Catch it', press: 'attack' }; }
  /** how far round to his bad side somebody stands (rad): under 0 is the good side */
  round(at: Vec, facing = this.fight.hero.facing): number {
    const p = this.fight.hero.pos, b = angDiff(facing, Math.atan2(at.x - p.x, at.z - p.z)); // (to his left is more)
    return this.open === 'right' ? -b : b;
  }

  // ---------------------------------------------------------------- what the fight asks
  hands(c: FightControls, look: Look): FightControls {
    this.clocks();
    const f = this.fight.fighter, l = Math.hypot(c.move.x, c.move.y), s = Math.sin(look.yaw), k = Math.cos(look.yaw);
    this.stick = l > 0.3 ? Math.atan2(-s * c.move.y + k * c.move.x, -k * c.move.y - s * c.move.x) : null;
    this.warded = f.parrying > 0; this.face = this.stick ?? this.fight.hero.facing;
    if (this.falling !== null) {
      if (c.consume('attack', 0.16)) this.catches();
      return never(c, (a) => a !== 'dodge');
    }
    const armed = this.armed, open = this.open;
    const base: Instead | null = !armed ? HANDS : this.blade === 'half' ? HALF : open ? WEAPONS.jian : null;
    f.instead = base && (open ? tired(base, this.sunk) : base);
    if (!armed) { if (f.drawn !== 'melee') f.drawn = 'melee'; return never(c, (a) => STEEL.has(a) || (open !== null && TWO.has(a)), (a) => (open && a === 'attack' ? 0 : c.heldFor(a))); }
    // (no hook, no heavy cut, no Wrap; nor the heavy one that a held press is)
    const m = open ? never(c, (a) => TWO.has(a), (a) => (a === 'attack' ? 0 : c.heldFor(a))) : c;
    return this.inner?.hands(m, look) ?? m;
  }
  private clocks(): void {
    for (const side of ['left', 'right'] as const) {
      const was = this.dead[side], to = this.to[side];
      this.dead[side] = to ? Math.min(1, was + DT / LESS.over) : Math.max(0, was - DT / LESS.wakes);
      if (!to && was > 0 && this.dead[side] === 0) this.emit({ type: 'back', side });
    }
    if (this.open) this.alone += DT;
    if (this.flight && (this.flight.t += DT / LESS.flies) >= 1) { this.lies = this.flight.to; this.flight = null; }
    if (this.falling !== null && (this.falling -= DT) <= 0) {
      const h = this.fight.hero, r = h.facing;
      this.falling = null; this.lies = { x: h.pos.x + Math.sin(r) * LESS.skids, y: h.pos.y, z: h.pos.z + Math.cos(r) * LESS.skids };
      this.emit({ type: 'dropped' });
    }
    const p = this.fight.hero.pos, at = this.lies;
    if (at && this.fight.hero.grounded && !this.fight.fighter.floored && Math.hypot(p.x - at.x, p.z - at.z) < LESS.takes && Math.abs(p.y - at.y) < 1) {
      this.lies = null; this.fight.fighter.act = null;
      if (this.gone(this.hand)) this.hand = this.hand === 'right' ? 'left' : 'right';
      this.emit({ type: 'has' });
    }
  }
  /** the cut never stops */
  private catches(): void {
    const { fight } = this, f = fight.fighter, p = fight.hero.pos;
    this.falling = null; this.hand = this.hand === 'right' ? 'left' : 'right';
    // (it had begun to wake, or it could not have caught anything)
    if (this.to[this.hand]) this.wakes(this.hand);
    this.dead[this.hand] = Math.min(this.dead[this.hand], 0.3);
    let foe: Foe | null = null, best = CATCH.reach + CATCH.lunge;
    for (const o of fight.foes) { const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z); if (o.open && d < best) { best = d; foe = o; } }
    const yaw = foe ? Math.atan2(foe.pos.x - p.x, foe.pos.z - p.z) : fight.hero.facing;
    f.act = { move: CATCH, weapon: f.melee, t: 0, late: 0, yaw, lunge: foe ? clamp(best - 1.5, 0, CATCH.lunge) : 0.4, hit: new Set(), arc: CATCH.arc };
    fight.emit({ type: 'swing', weapon: f.melee, move: CATCH.id, heavy: true });
    this.emit({ type: 'caught', foe });
  }
  after(look: Look): void {
    // With one arm he wards the way he stands, and nobody turns him: to turn the bad side away is what the player learns
    if (this.open && !this.warded && this.fight.fighter.parrying > 0) this.fight.hero.facing = this.face;
    if (this.armed) this.inner?.after(look);
  }
  meets(tell: Tell, mul: number, d: Vec, heavy: boolean): boolean {
    const f = this.fight.fighter;
    if (this.open) {
      const b = this.round(tell.foe.pos);
      if (b > LESS.past || b < -LESS.round) { if (f.parrying > 0) this.emit({ type: 'openSide', foe: tell.foe }); f.parrying = 0; return false; }
    }
    return this.armed && (this.inner?.meets(tell, mul, d, heavy) ?? false);
  }
  may(what: 'drop'): boolean { return this.armed && !this.open && (this.inner?.may(what) ?? true); }

  // ---------------------------------------------------------------- the one who has seen it
  /** the same kind, who goes round to the dead side before every blow */
  sides(kind: OwnKind): OwnKind {
    return { ...kind, mind: (f, b) => {
      const own = kind.mind(f, b), mine = Object.create(own) as Mind;
      let t = 0, last = -1;
      mine.fight = () => {
        const p = this.fight.hero.pos, open = this.open, now = this.fight.time;
        if (!open) return own.fight?.() ?? false;
        if (now - last > 0.3) t = 0; // (a blow since: from the beginning)
        last = now; t += DT;
        const far = Math.hypot(f.pos.x - p.x, f.pos.z - p.z);
        if (far > 5 || this.round(f.pos) > LESS.sidesTo * 0.6 || t > LESS.sidesFor) return own.fight?.() ?? false;
        const way = this.fight.hero.facing + (open === 'left' ? 1 : -1) * LESS.sidesTo;
        b.face(p, 8);
        b.go({ x: p.x + Math.sin(way) * LESS.sidesAt, y: p.y, z: p.z + Math.cos(way) * LESS.sidesAt }, f.kind.speed * 0.8);
        return true;
      };
      // (and on round while she winds up, for a cut of his in that second turns him to her again)
      mine.during = (act, left) => {
        own.during?.(act, left);
        const open = this.open, h = this.fight.hero, r = this.round(f.pos);
        if (!open || left < LESS.sidesLast || r > LESS.sidesTo * 0.9 || !f.grounded) return;
        const x = f.pos.x - h.pos.x, z = f.pos.z - h.pos.z, l = Math.hypot(x, z) || 1, way = open === 'left' ? 1 : -1;
        b.step((z / l) * way, (-x / l) * way, f.kind.speed);
      };
      return mine;
    } };
  }
}
