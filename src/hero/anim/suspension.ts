import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';

// A short pendulum below the grip. Keep the deflection in world space.
// Turning his shoulders changes which knee feels it, never the energy.
const LENGTH = .87, RESTORE = 9.81 / LENGTH, DAMPING = 2.78;

export class Suspension {
  private live = false;
  private vx = 0; private vy = 0; private vz = 0;
  private x = 0; private z = 0;
  private dx = 0; private dz = 0;
  fore = 0;
  side = 0;
  tension = 0;

  reset(): void {
    this.live = false;
    this.x = this.z = this.dx = this.dz = this.fore = this.side = this.tension = 0;
  }

  step(dt: number, v: Vec, sin: number, cos: number): void {
    if (!(dt > 0)) return;
    if (!this.live || dt > .25) {
      this.reset();
      this.live = true;
      this.vx = v.x; this.vy = v.y; this.vz = v.z;
    }
    const ax = (v.x - this.vx) / dt, az = (v.z - this.vz) / dt;
    // Integrate the extra load on his shoulders over part of a breath.
    // A fast pullout spreads this over several tenths of a second.
    const y = Math.max(0, v.y - this.vy) / dt;
    this.tension = clamp(this.tension * Math.exp(-dt * 4.1) + y / 55 * (1 - Math.exp(-dt * 4.1)), 0, 1);
    this.vx = v.x; this.vy = v.y; this.vz = v.z;
    // The body follows some of the drive directly through the shoulders.
    // Limit the remaining angle by how far he can tuck either knee.
    const n = Math.ceil(dt * 120), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.dx += h * (-.248 * ax - RESTORE * this.x - DAMPING * this.dx);
      this.dz += h * (-.248 * az - RESTORE * this.z - DAMPING * this.dz);
      this.x = clamp(this.x + h * this.dx, -.49, .49);
      this.z = clamp(this.z + h * this.dz, -.49, .49);
    }
    this.fore = this.x * sin + this.z * cos;
    this.side = this.x * cos - this.z * sin;
  }
}
