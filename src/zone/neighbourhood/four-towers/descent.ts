// Yau's note on the landing names the four full-width brass treads. Leave
// the controls and the street alone. A missed tread can be taken again.
import type { Vec } from '../../../core/hook';
import { first, steps, tread, x } from '../../../districts/linen-walk/landings';
import { FIRST, starts, STREET } from '../../../districts/linen-walk/site';
import type { Visit } from '../../visit';
import { onStrip } from './pass';

const rest = .22;
export const treads = [0, 5, 10, 15, steps].map(i => ({
  x, y: FIRST - (FIRST - STREET) * i / steps,
  z: starts[1] + first + (i === steps ? i + 1.9 : i + .58) * tread,
}));
const teaching = new WeakMap<Visit, Descent>();
export const lesson = (visit: Visit) => teaching.get(visit);

export class Descent {
  next = 0;
  pause = 0;
  private warned = false;
  constructor(readonly visit: Visit) { teaching.set(visit, this); }
  end() { if (teaching.get(this.visit) === this) teaching.delete(this.visit); }
  walk(dt: number, p: Vec, speed: number, grounded: boolean) {
    if (p.z < starts[1] - 1.66 || p.z > starts[1] + 9.4 || p.x < 123.2 || p.x > 131.65 ||
      p.y < STREET - .23 || p.y > FIRST + .33 || (p.z > starts[1] + 2.3 && !onStrip(p) && p.y < FIRST - 1.2)) return 'left';
    const at = treads[this.next];
    if (!at) return 'done';
    const here = Math.abs(at.x - p.x) < .75 && Math.abs(at.z - p.z) < .58 && Math.abs(at.y - p.y) < .44;
    this.pause = here && grounded && speed < .4 ? this.pause + dt : 0;
    if (this.pause >= rest) {
      ++this.next;
      this.pause = 0;
      this.warned = false;
      return this.next === treads.length ? 'done' : 'quiet';
    }
    if (p.z > at.z + .7 && !this.warned) {
      this.warned = true;
      return 'miss';
    }
    return 'on';
  }
}
