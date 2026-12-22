// What the sword of somebody with one hand covers, how fast she comes round, and what takes the cover away. The rules alone:
// it knows no body. Yaws are as everywhere: + is to her left.
import { angDiff, TAU } from '../core/rng';

const rad = (deg: number): number => (deg / 360) * TAU;

export const ONE_HAND = {
  /** her sword covers all of her but this, round to her left (degrees from where she faces) */
  open: [60, 180],
  /** she comes round so fast (rad/s), and at half that for so long after a blow of her own (s) */
  turns: 3.2, spent: 0.7,
  /** one sword has to come back before it strikes again (s) */
  rest: 0.45,
} as const;

export class Guard {
  private last = -9; private openTo = -9;
  /** `now`: the fight's clock. While the fight stands still for a blow, so does she */
  constructor(private readonly now: () => number) {}
  /** a blow of hers has landed, or been turned */
  struck(): void { this.last = this.now(); }
  /** cut: that brings her round at once at all the speed she has */
  woke(): void { this.last = -9; }
  /** for so long (s) her sword is not hers to use: held, beaten through, or gone after a cut that never came */
  opened(secs: number): void { this.openTo = Math.max(this.openTo, this.now() + secs); }
  get held(): boolean { return this.openTo > this.now(); }
  get since(): number { return this.now() - this.last; }
  get spent(): boolean { return this.since < ONE_HAND.spent; }
  get rate(): number { return this.spent ? ONE_HAND.turns / 2 : ONE_HAND.turns; }
  /** may she begin another? */
  get ready(): boolean { return this.since >= ONE_HAND.rest && !this.held; }
  /** does a blow that comes from `from` (a yaw, from her) meet her sword, while she faces `facing`? */
  covers(facing: number, from: number): boolean {
    if (this.held) return false;
    const at = angDiff(facing, from);
    return !(at >= rad(ONE_HAND.open[0]) && at <= rad(ONE_HAND.open[1]));
  }
}
