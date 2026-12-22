// How far he has fallen, and what that does to him. One rule for everybody who falls: Ren Tao, a guard, a boss.
// The count starts at the last thing that held them, and never at a jump, a dash or a run on a wall.
import { lerp } from '../core/rng';
import { N } from './numbers';

export type Landing = 'clean' | 'hurt' | 'dead';

/** what a fall of so many metres on to bare ground does */
export const landing = (drop: number): Landing => (drop <= N.fallClean ? 'clean' : drop <= N.fallDeadly ? 'hurt' : 'dead');
/** the part of full health a fall that only hurts takes */
export const hurtBy = (drop: number): number =>
  landing(drop) !== 'hurt' ? 0 : lerp(N.hurtLeast, N.hurtMost, (drop - N.fallClean) / (N.fallDeadly - N.fallClean));
/** health after it: the last tenth is never taken by a fall that only hurts */
export const healthAfter = (hp: number, max: number, drop: number): number =>
  landing(drop) === 'dead' ? 0 : Math.min(hp, Math.max(N.hurtFloor * max, hp - hurtBy(drop) * max));
/** what is left of a fall after going through an awning, a stall roof or a sign */
export const throughAwning = (drop: number): number => Math.min(N.awningLeaves, Math.max(0, drop - N.awningTakes));

export class Fall {
  /** the highest his feet were since something held him */
  top = 0;
  /** something holds him, here */
  held(y: number): void { this.top = y; }
  /** one tick in the air */
  at(y: number): void { if (y > this.top) this.top = y; }
  drop(y: number): number { return Math.max(0, this.top - y); }
  /** something broke under him */
  broken(y: number): void { this.top = y + throughAwning(this.drop(y)); }
}
