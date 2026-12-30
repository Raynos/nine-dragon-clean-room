// Sound travels with the event. Every bank gets a catch, then each
// balcony's paper can be heard passing the high beam in the opening.
import type { Vec } from '../../core/hook';
import type { SfxId } from '../../audio/types';
import type { Wishes } from './wish-flight';
import type { Hear } from './festival-sky';

export class Festival {
  private close = false;
  private hooks = 0;
  private folds = 0;
  constructor(private readonly sound: (id: SfxId, at: Vec) => void) {}
  readonly sky: Hear = (cue, at, silk) => {
    if (cue === 'charge') this.sound('sky-climb', at);
    if (cue === 'break') this.sound(silk ? `sky-${silk}` : 'sky-burst', at);
    if (cue === 'embers') this.sound('sky-spark', { x: at.x + 1.7, y: at.y - 3.7, z: at.z });
  };
  trigger(at: Vec): void {
    this.folds = this.hooks = 0;
    this.sound('lantern-catch', at);
  }
  draw(dt: number, eye: Vec, lamp: Vec, w: Wishes): void {
    if (dt <= 0) return;
    const d = Math.hypot(eye.x - lamp.x, eye.y - lamp.y, eye.z - lamp.z);
    if (d > 12) this.close = false;
    else if (!this.close && d < 8.45) {
      this.close = true;
      this.sound('lantern-fan', lamp);
    }
    if (!w.running || w.age > 7) return;
    for (const a of w.all) {
      const bank = 1 << a.bank;
      if (!(this.hooks & bank) && a.open > .36) {
        this.hooks |= bank;
        this.sound('lantern-bamboo', a);
      }
      const layer = bank << (a.y0 < 240 ? 3 : 0);
      if (!(this.folds & layer) && a.y > 247.86) {
        this.folds |= layer;
        this.sound('lantern-paper', a);
      }
    }
  }
}
