// The Change (Doctor Lin, M14): the second cut comes out of the other hand, with the stick to a side. It goes in from their left.
import type { Move } from '../../combat/data';
import { angDiff } from '../../core/rng';
import { DT, type Art, type Moves, type Press } from '../moves';

export const CHANGE: Move = { id: 'change', wind: 0.16, active: 0.07, next: 0.3, end: 0.5, reach: 2.8, arc: 120, mul: 1.15, poise: 1.4, lunge: 1.2, knock: 1.5, stop: 5 };
/** from how far round to their left it comes (rad); how far off them the stick must point (rad, either way). Anywhere but at them: seen from beside, a side is up or down */
export const ROUND = 1.75, SIDE = 0.7;

/** and so late may the press come, when the first cut is already over (s): with the stick to a side he is out of it at once */
export const LATE = 0.2;

export class Change implements Art {
  readonly id = 'change'; readonly button = 'attack';
  /** pressed in good time, and waiting for the first cut to be done with (the fighter keeps an early press for himself) */
  private want: object | null = null;
  /** the first cut, once it is over: the way it went, and how long ago */
  private over: { yaw: number; ago: number } | null = null;
  constructor(private readonly m: Moves) {}
  /** he is in the first cut, and it has struck */
  private get first(): boolean { const a = this.m.fight.fighter.act; return !!a && a.move.id === 'cut' && a.t >= a.move.wind && a.t < a.move.end; }
  chance(): boolean { return this.first && this.m.pick(0, CHANGE.reach, null, 1.6) !== null; }
  hands(p: Press): void {
    const a = this.m.fight.fighter.act;
    if (!this.m.knows.does('change')) return;
    if (this.first) this.over = { yaw: a!.yaw, ago: 0 };
    else { this.want = null; if (a || !this.over || !this.m.ready || (this.over.ago += DT) > LATE) { this.over = null; return; } }
    const foe = this.m.pick(0, CHANGE.reach + 0.4, this.over!.yaw, 1.2);
    if (!foe) return;
    if (!a || this.want !== a) {
      const off = p.stick === null ? 0 : Math.abs(angDiff(this.m.to(foe).yaw, p.stick));
      if (off < SIDE || !this.m.pressed(p.c, 'attack')) return;
      this.want = a;
    }
    if (a && a.t + DT < a.move.next - 1e-6) return; // (on the tick it is done, and no later: with the stick over, he would walk out of it)
    this.want = this.over = null;
    this.m.swingAt(CHANGE, foe, Math.max(0, Math.min(CHANGE.lunge!, this.m.to(foe).gap - 1.2)), ROUND);
    this.m.did('change', foe);
  }
}
