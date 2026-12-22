// A lamp somebody turns: its round of light goes over the ground to one end and back, so many seconds each way (M5: four
// and four). What it finds, it has found; and it can be blocked for a while.
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import { M } from '../metrics';

export interface SweepPlan { /** the lamp */ from: () => Vec; a: Vec; b: Vec; secs: number; r: number; /** this long in it and he is found (s) */ sure: number }
export class Sweep {
  t = 0;
  /** 0 to 1: how sure it is of him */
  hot = 0;
  /** something hangs in front of it for so long (s) */
  blocked = 0;
  lit = true;
  constructor(private readonly fight: Fight, readonly plan: SweepPlan) {}
  /** the middle of the light, after so many more seconds */
  spot(later = 0): Vec {
    const { a, b, secs } = this.plan, u = ((this.t + later) / secs) % 2, k = u < 1 ? u : 2 - u;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
  }
  get on(): boolean { return this.lit && this.blocked <= 0; }
  get found(): boolean { return this.hot >= 1; }
  block(secs: number): void { this.blocked = secs; this.hot = 0; }
  /** it starts out again from its first end */
  restart(): void { this.t = 0; }
  tick(): void {
    this.t += M.tick;
    this.blocked = Math.max(0, this.blocked - M.tick);
    const s = this.spot(), h = this.fight.hero.pos, f = this.plan.from();
    const seen = this.on && Math.hypot(s.x - h.x, s.z - h.z) < this.plan.r && [0.5, 1.5].some((y) => this.fight.clear(f, { x: h.x, y: h.y + y, z: h.z }));
    this.hot = clamp(this.hot + (seen ? M.tick / this.plan.sure : -M.tick / 0.5), 0, 1);
  }
}
