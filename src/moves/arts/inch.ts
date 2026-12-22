// The Inch (Foreman Wu, M5): with the stick let go, a cut at somebody just out of reach does not step in. He lunges,
// the whole of him behind the point, and is back where he stood: over a live strip, or in and out before they turn.
import type { Move } from '../../combat/data';
import { type Art, type Moves, type Press } from '../moves';

export const INCH: Move = { id: 'inch', wind: 0.1, active: 0.07, next: 0.42, end: 0.6, reach: 2.6, arc: 40, mul: 1.15, poise: 1.4, lunge: 0, knock: 1.5, stop: 4 };
/** nearer than this an ordinary cut finds them with no step to speak of (m, to their skin). `reach` is as far as his arm and the blade go in a lunge, and no further: the point is seen to arrive */
export const EDGE = 1.7;

export class Inch implements Art {
  readonly id = 'inch'; readonly button = 'attack';
  constructor(private readonly m: Moves) {}
  private get foe() { return this.m.pick(EDGE, INCH.reach - 0.05, null, 1.2); }
  chance(): boolean { return this.m.ready && this.foe !== null; }
  hands(p: Press): void {
    const { fighter: f } = this.m.fight;
    if (p.stick !== null || !this.m.knows.does('inch') || !this.m.ready || f.finish || f.counter > 0 || f.parrying > 0) return;
    const foe = this.foe;
    if (!foe || !this.m.pressed(p.c, 'attack')) return;
    this.m.swing(INCH, this.m.to(foe).yaw);
    this.m.did('inch', foe);
  }
}
