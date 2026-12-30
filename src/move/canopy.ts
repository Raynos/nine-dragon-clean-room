import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import { M } from '../metrics';

/** Kang's umbrella. The ribs lag the handle in a turn. Take the
 * difference in velocity over a short interval rather than dividing
 * adjacent pictures by dt (the controller advances at fixed steps). */
export class Canopy {
  private x = 0;
  private y = 0;
  private z = 0;
  private time = 0;
  private rest = 0;
  private loaded = false;
  /** Fraction of a fast crossing, and tension from the change of course. */
  flow = 0;
  load = 0;
  lagX = 0;
  lagZ = 0;
  snap = 0;

  fold(): void {
    this.time = this.flow = this.load = this.rest = this.lagX = this.lagZ = this.snap = 0;
    this.loaded = false;
  }
  /** True just as a new load bends the ribs. */
  open(dt: number, v: Vec): boolean {
    if (dt <= 0) return false;
    if (this.time === 0) { this.x = v.x; this.y = v.y; this.z = v.z; }
    this.time += dt;
    this.rest -= dt;
    const k = 1 - Math.exp(-dt * 4.7);
    const dx = v.x - this.x, dy = v.y - this.y, dz = v.z - this.z;
    this.lagX = clamp(dx / 4, -1, 1);
    this.lagZ = clamp(dz / 4, -1, 1);
    this.x += dx * k; this.y += dy * k; this.z += dz * k;
    const horizontal = Math.hypot(v.x, v.z) / M.glideSpeed;
    const vertical = clamp(Math.abs(v.y) / M.glideSink, 0, 2.5);
    const speed = Math.hypot(horizontal, .38 * vertical);
    this.flow += (clamp(speed, 0, 1.34) - this.flow) * (1 - Math.exp(-dt * 8));
    this.load = clamp(Math.hypot(dx, 1.4 * dy, dz) / 3.6, 0, 1);
    this.snap *= Math.exp(-dt * 5.7);
    if (this.load < .26) this.loaded = false;
    if (this.loaded || this.load < .5) return false;
    this.loaded = true;
    if (this.time < .53 || this.rest > 0) return false;
    this.snap = this.load;
    this.rest = .86;
    return true;
  }
}
