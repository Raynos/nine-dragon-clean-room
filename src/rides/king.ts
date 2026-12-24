// Who is on the roof with him (row K28). A stand-in for the Rail King (his own row makes the real one): only what the train asks
// of a fight on it. One slow blade as long as the roof is wide, dragged so that its sparks show the side; a bow one second before
// every beam; swings that come with the beams; there and back in the last bend. And Mrs Fong's men, in the dark of the ride with no power.
import { foeHit, heroHp } from '../combat/balance';
import type { Attack } from '../foes/data';
import type { Blow, Foe } from '../foes/foe';
import { flat, way } from '../foes/field';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../foes/mind';
import { angDiff, clamp } from '../core/rng';
import { M } from '../metrics';
import { fromCar } from '../core/rides';
import type { Passing } from './passing';
import { alongAt, CAR, carAt } from './train';

export const KING = {
  /** the warning of his swing, and of the way back; the rest after it; and between two of them (s) */
  wind: 1.3, again: 0.85, spent: 1.7, rest: 1.9,
  /** half of Tao's health, clean */
  bite: 0.5,
  /** whoever has fallen once, twice or oftener: so much of that bite is left, and so much longer is he spent, and rests. The first try is as hard as it ever was */
  eases: { bite: [1, 0.65, 0.45], waits: [1, 1.2, 1.5] },
  /** right behind Tao is less than this to the side of him (m), and so fast he gets out of there (m/s) */
  clear: 0.8, drags: 1.7,
  /** he bows this long before a beam (s) */
  bow: 1,
  /** with the beams: the blow lands this long before one (s) */
  with: 0.22,
  /** he cannot be beaten sooner than the ride has him beaten: the least that is left of him in each part of it */
  least: { first: 0.68, second: 0.36, third: 0.05 },
  /** what a cut from the front leaves of itself while he is not spent */
  front: 0.3,
  /** he goes round to the front of the train again, at this pace (m/s), for so long at most (s): what comes, comes from behind him, and the one before him sees it come */
  round: 5.6, roundFor: 4,
} as const;

/** how much kinder he is from try to try */
export interface Eases { readonly bite: readonly number[]; readonly waits: readonly number[] }
/** which part of the ride it is, for him */
export interface Ground { part: 'first' | 'second' | 'third'; /** he swings with the beams, twice, and from which side the roof is high (1 left, -1 right, 0 level) */ withBeams: boolean; twice: boolean; high: number; /** he stands on firm ground, with no train under him: there is no front of it to go round to */ firm?: true }

/** what he has to know of the ride. On firm ground nothing comes: `due` is null, and the rest is never asked */
export type Under = Pick<Passing, 'due' | 'ride' | 'way' | 'along'>;
/** what the box at the bottom says after three such cuts in a row (src/play/weak-cuts.ts) */
const FRONT = { word: 'Blocked', line: 'His rail stops your blade. Dodge under the swing, then cut while it drags him round.' };
export class King implements Mind {
  readonly look: Shown & { side: number } = { stance: 'drag', k: 0, side: 1 };
  readonly dogged = true;
  /** (as long as the roof is wide, and he swings with the beams: beside him he would else never get his turn) */
  readonly looms = 3.6;
  swivel = 3;
  /** where his blade will come from: 1 his own left, -1 his right. It is dragged on that side, and the sparks are there */
  side = 1;
  swings = 0;
  spent = 0;
  /** seconds he has been on his way round */
  private rounds = 0;
  /** for which try his blows are made */
  private eased = 0;
  constructor(readonly f: Foe, private readonly b: Grip, private readonly passing: Under, private readonly ground: () => Ground, private readonly falls: () => number = () => 0, private readonly eases: Eases = KING.eases) {}
  /** which try it is: 0 the first, 2 the third and all after it */
  get easy(): number { return Math.min(this.falls(), this.eases.bite.length - 1); }
  /** seconds until he is under a beam */
  get due(): number { return this.passing.due(this.f.pos)?.t ?? Infinity; }
  tick(): void {
    this.spent -= M.tick;
    if (this.eased !== this.easy && !this.f.act) { this.eased = this.easy; this.f.change(blows(this.f.level, this.eased, this.eases), this.f.kind.speed, 0); }
    const bows = this.due < KING.bow && !(this.f.act && !this.f.act.tell.struck);
    this.look.k = clamp((this.look.k ?? 0) + (bows || this.due < 0.3 ? M.tick / 0.22 : -M.tick / 0.3), 0, 1);
    this.look.stance = this.spent > 0 ? 'spent' : 'drag'; this.look.side = this.side;
  }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, g = this.ground(), w = way(f.pos, h), at = Math.atan2(w.x, w.z), due = this.due;
    b.face(h, this.spent > 0 ? 1.2 : 5);
    if (g.firm) { if (this.spent > 0) return true; if (w.d < 3.3 && Math.abs(angDiff(f.facing, at)) < 0.7) b.ask('slash'); if (w.d > 2.5) b.go(f.fight.heroGround, w.d > 5 ? 3.6 : 2.1); else if (w.d < 1.3) b.step(-w.x, -w.z, 1.4); return true; }
    // (right behind Tao he would be all that one sees of either: he drags himself out to the side, spent or not, as long as he need not bow)
    const { ride } = this.passing, me = carAt(ride, f.pos), he = carAt(ride, h), { way: goes } = this.passing, ahead = goes * (alongAt(ride, me.i, me.l.z) - alongAt(ride, he.i, he.l.z));
    if (ahead < 0.4 && ahead > -3 && Math.abs(me.l.x - he.l.x) < KING.clear && !f.act && due > KING.bow) { const side = Math.abs(he.l.x) > 0.25 ? -Math.sign(he.l.x) : me.l.x < 0 ? -1 : 1; b.go(fromCar(me.pose, { x: side * 1.15, y: CAR.roof, z: me.l.z }), KING.drags); return true; }
    if (this.spent > 0) return true;
    // (in a bend he swings from the high side, downhill)
    if (g.high && b.ready('slash')) { const yaw = this.passing.ride.cars[0].pose.yaw, facing = Math.cos(f.facing - yaw) > 0 ? 1 : -1; this.side = g.high * facing; }
    const front = this.front(), when = (front || this.rounds >= KING.roundFor) && (g.withBeams && due < 8 ? Math.abs(due - KING.wind - KING.with) < 0.06 : due > KING.wind + 0.7 || due < 0.05);
    if (flat(f.pos, h) < 3.3 && when && Math.abs(angDiff(f.facing, at)) < 0.7) b.ask('slash');
    if (due < KING.bow) return true;
    // passed under, he is on the wrong side: he shoulders his way round to the front
    if (ahead < 0.4 && this.rounds < KING.roundFor && !f.act) {
      this.rounds += M.tick;
      // (first to the side Tao leaves him, then past)
      const side = Math.abs(he.l.x) > 0.25 ? -Math.sign(he.l.x) : me.l.x < 0 ? -1 : 1, beside = Math.abs(me.l.x - he.l.x) > 0.8, z = beside || ahead > -0.6 ? he.l.z + goes * 2.6 : he.l.z - goes * 0.7;
      b.go(fromCar(he.pose, { x: side * 1.15, y: CAR.roof, z }), KING.round); return true;
    }
    if (ahead > 1) this.rounds = 0;
    // after him, slowly: he gives no ground, and there is no way round him
    const d = w.d; if (d > 2.5) b.go(f.fight.heroGround, d > 5 ? 3.6 : 2.1); else if (d < 1.3) b.step(-w.x, -w.z, 1.4);
    return true;
  }
  /** is he nearer to the front of the train than Tao? */
  private front(): boolean { const { passing: p, f } = this; return p.along(f.pos) - p.along(f.fight.hero.pos) > 0.4; }
  strike(act: Act): boolean {
    if (act.t <= 0) {
      this.swings++;
      const last = act.a.id === 'backhand' || !this.ground().twice;
      if (last) this.spent = KING.spent * this.eases.waits[this.easy]!; else act.a = { ...act.a, then: 'backhand', recover: 0.12 };
      this.side = -this.side;
    }
    return false;
  }
  blow(b: Blow) {
    const { f } = this, hot = this.spent > 0 || Math.abs(angDiff(f.facing, Math.atan2(-b.dx, -b.dz))) > 1.9, least = KING.least[this.ground().part] * f.maxHp;
    if (!hot) f.fight.emit({ type: 'clang' });
    const amount = Math.max(0, Math.min(b.amount * (hot ? 1 : KING.front), f.hp - least));
    return { amount, poise: 0, knock: 0, blocked: !hot, ...(!hot && { weak: FRONT }) };
  }
  struck(): void { if (this.ground().part === 'third' && this.f.hp <= KING.least.third * this.f.maxHp + 1) quits(this.f); }
  last(): boolean { quits(this.f); return true; }
  /** on one knee, and he still knows where the beams are */
  out(): void { this.look.stance = 'knee'; this.b.face(this.f.fight.hero.pos, 2); this.b.move(); }
}
const blade = (id: string, o: Partial<Attack>): Attack => ({ id, name: 'The rail', does: 'dodge', strike: 'arc', from: [0, 3.5], wind: KING.wind, recover: 1.1, cd: KING.rest, mul: 1, reach: 3.5, arc: 250, knock: 9, heavy: true, lock: 0.3, ...o });
/** his two swings, for somebody who has fallen so often */
export function blows(level: number, easy = 0, eases: Eases = KING.eases): Attack[] {
  const mul = (KING.bite * eases.bite[easy]! * heroHp(level)) / foeHit(level, level, 1), cd = KING.rest * eases.waits[easy]!;
  return [blade('slash', { mul, cd }), blade('backhand', { mul: mul * 0.8, cd, wind: KING.again, chained: true })];
}
/** `falls`: how often he has thrown him off, or down. `hp`: his health, in that of a common man of his level */
export function kingKind(level: number, passing: Under, ground: () => Ground, falls?: () => number, hp = 6.5, eases: Eases = KING.eases): OwnKind {
  return {
    id: 'red_pole', family: 'works', name: 'The Rail King', zh: '', levels: [1, 20], outline: '', asks: 'Under it. Not over, not round.', hp, speed: 3.6, keep: 2.4, poise: 99, radius: 0.5, height: 2, elite: true,
    attacks: blows(level, 0, eases),
    mind: (f, b) => new King(f, b, passing, ground, falls, eases),
  } as OwnKind;
}
export const kingOf = (f: Foe | null | undefined): King | null => (f?.mind instanceof King ? f.mind : null);
