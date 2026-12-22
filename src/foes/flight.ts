// How a machine stays in the air. It has a place it wants to be and it gets there with a little weight: it leans into it,
// overshoots, and comes back. A wall in the way takes it up and over. Pulled down with the hook, or knocked down, it falls
// like anything else, lies there for a moment, and then it climbs again.
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import type { Blow, Foe } from './foe';
import type { Grip } from './mind';

const DT = 1 / 60;
export class Flight {
  /** how fast it goes now (m/s) */
  readonly v = { x: 0, y: 0, z: 0 };
  private readonly to = { x: 0, y: 0, z: 0 };
  private over = 0;
  constructor(private readonly f: Foe, private readonly b: Grip, readonly fast: number, private readonly quick = 3.2) { Object.assign(this.to, f.pos); }
  /** it wants to be there, and goes there at most so fast */
  want(at: Vec, fast = this.fast): void { Object.assign(this.to, at); this.top = fast; }
  private top = 0;
  /** a blow pushes it, more than it would a man */
  knocked(b: Blow): void { this.v.x += b.dx * b.knock * 1.2; this.v.z += b.dz * b.knock * 1.2; this.v.y -= 0.6; }
  get up(): boolean { const { st } = this.f; return !this.f.yielded && (st === 'fight' || st === 'attack' || st === 'idle' || st === 'stagger' || st === 'home'); }
  /** the whole of its moving, each tick: for `Mind.move`. False when it is falling, and falls as anybody does */
  move(): boolean {
    const { f, v, to } = this;
    if (!this.up) { v.x = v.z = 0; v.y = 0; return false; }
    if (f.st === 'stagger') { v.x *= 0.96; v.z *= 0.96; v.y = Math.max(-1.6, v.y - 5 * DT); }
    else {
      const x = to.x - f.pos.x, y = to.y + (this.over > 0 ? 3 : 0) - f.pos.y, z = to.z - f.pos.z, d = Math.hypot(x, y, z) || 1e-6, s = Math.min(this.top, d * 2.2), k = 1 - Math.exp(-this.quick * DT);
      v.x += ((x / d) * s - v.x) * k; v.y += ((y / d) * s - v.y) * k; v.z += ((z / d) * s - v.z) * k;
    }
    this.over -= DT;
    if (this.b.fly(v.x, v.y, v.z) < 0.45 && Math.hypot(v.x, v.z) > 0.8) this.over = 0.9; // something solid: up
    return true;
  }
  /** how far it leans: forward and to its left (rad), for the drawing */
  get lean(): { ahead: number; aside: number } {
    const s = Math.sin(this.f.facing), c = Math.cos(this.f.facing), { v } = this;
    return { ahead: clamp((v.x * s + v.z * c) * 0.06, -0.5, 0.5), aside: clamp((v.x * c - v.z * s) * 0.06, -0.5, 0.5) };
  }
}
/** the height of the ground under there: the air over a gap counts as level with where the hero stands */
export const over = (f: Foe, x: number, z: number, high: number): Vec => { const y = f.fight.heroGround.y; return { x, y: (f.nav.nearest({ x, y, z }, 0.8)?.y ?? y) + high, z }; };
