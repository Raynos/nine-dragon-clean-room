// A wheel to wind, held to the save: he may let go, walk away or close the page, and the ratchet has what he had won.
import type { Wheels } from '../zone/parts/wheels';
import { Asking, type Ask, type Hands, type Heard } from './ask';

export class Wheel {
  readonly asking: Asking;
  /** `name`: "quest.step", or "quest.step.2" where a step has several. `soon`: something worth keeping has happened */
  constructor(private readonly kept: Wheels, private readonly name: string, ask: Ask, private readonly soon: () => void = () => {}) { this.asking = new Asking(ask); }
  /** he takes hold of it */
  start(): this { this.asking.start(this.kept[this.name] ?? 0); return this; }
  /** and leaves it */
  stop(): void { this.asking.stop(); }
  tick(hands: Hands): Heard {
    const a = this.asking, heard = a.tick(hands);
    // (whole teeth only: what lies between two of them runs back)
    if (heard === 'count' || heard === 'done') { this.kept[this.name] = a.count / a.times; this.soon(); }
    return heard;
  }
}
