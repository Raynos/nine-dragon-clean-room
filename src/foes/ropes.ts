// How a man gets from one ledge to another: hand under hand down his rope to the ground, along it, and up the next. He can
// be struck and hooked all the way. For those who fight from above: marksman, dropper, slinger.
import type { Vec } from '../core/hook';
import { fieldOf, flat, type Perch } from './field';
import type { Foe } from './foe';
import type { Grip } from './mind';

const DOWN = 6;
export class Ropes {
  private legs: { to: Vec; air: boolean }[] = [];
  constructor(private readonly f: Foe, private readonly b: Grip, private readonly climb = 4.2) {}
  get busy(): boolean { return this.legs.length > 0; }
  /** he hangs on one now */
  get up(): boolean { return !!this.legs[0]?.air; }
  /** off to that one, from wherever he is */
  to(next: Perch): void {
    const field = fieldOf(this.f.fight), old = field.perchOf(this.f), high = !!old && Math.abs(old.at.y - this.f.pos.y) < 1;
    this.legs = [...(high ? [{ to: old.foot, air: true }] : []), { to: next.foot, air: false }, { to: { ...next.foot, y: next.at.y + 0.1 }, air: true }, { to: next.at, air: true }];
    field.take(next, this.f);
  }
  /** down his rope and no further */
  down(from: Perch): void { this.legs = [{ to: from.foot, air: true }]; fieldOf(this.f.fight).leave(this.f); }
  /** each tick of `fight` while it is busy: along the ground */
  go(): void {
    const { f, b } = this, leg = this.legs[0];
    if (!leg) return;
    b.face(leg.to, 8);
    if (!leg.air && (flat(f.pos, leg.to) < 0.5 || !b.go(leg.to, f.kind.speed))) this.legs.shift();
  }
  /** for `Mind.move`: true while the rope has him */
  move(): boolean {
    const leg = this.legs[0], { f, b } = this;
    if (!leg?.air || f.st !== 'fight') return false;
    const x = leg.to.x - f.pos.x, y = leg.to.y - f.pos.y, z = leg.to.z - f.pos.z, d = Math.hypot(x, y, z), s = (y < -0.2 ? DOWN : this.climb) / 60;
    if (d <= s) { b.put(leg.to); this.legs.shift(); if (!this.legs.length) f.home = { ...leg.to }; } else b.put({ x: f.pos.x + (x / d) * s, y: f.pos.y + (y / d) * s, z: f.pos.z + (z / d) * s });
    return true;
  }
  /** for `Mind.land`: thrown or pulled off, he is down here now */
  fell(): void { if (this.f.st === 'air') this.drop(); }
  drop(): void { this.legs = []; fieldOf(this.f.fight).leave(this.f); }
}
/** the ledge he is on, if he is on one; it is his from now on */
export function ledge(f: Foe): Perch | null {
  const field = fieldOf(f.fight), mine = field.perchOf(f);
  if (mine && flat(mine.at, f.pos) < 1.5 && Math.abs(mine.at.y - f.pos.y) < 1.2) return mine;
  const here = field.perches.find((p) => !field.holder(p) && flat(p.at, f.pos) < 1.2 && Math.abs(p.at.y - f.pos.y) < 1.2) ?? null;
  if (here) field.take(here, f);
  return here;
}
