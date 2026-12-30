import type { Action, Input } from '../core/input';

// For the duration of a raised camera, borrow his view and both hands.
// On lowering it, neither his weapon nor his usual viewpoint has changed.
const SHUTTER: Action[] = ['attack','fire'];
const LENS: Action[] = ['aim','heavy','nextMelee','nextRanged'];

export class Finder {
  power = 1;
  eyes = true;

  next(): void { this.power = this.power % 3 + 1; }

  fov(wide: number): number {
    if (this.power === 1) return wide;
    return 360 / Math.PI * Math.atan(Math.tan(wide * Math.PI / 360) / this.power);
  }

  read(input: Input): void {
    if (input.consume('view')) this.eyes = !this.eyes;
    for (const a of SHUTTER) if (input.consume(a)) {
      input.spends(a);
      input.tap('photo');
    }
    for (const a of LENS) if (input.consume(a)) {
      input.spends(a);
      if (a === 'nextMelee') this.power = Math.min(this.power + 1,3);
      else if (a === 'nextRanged') this.power = Math.max(this.power - 1,1);
      else this.next();
    }
  }
}
