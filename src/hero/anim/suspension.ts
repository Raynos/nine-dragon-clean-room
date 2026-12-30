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
  private rate = 0;
  fore = 0;
  side = 0;
  tension = 0;
  shoulders = 0;
  legs = 0;

  reset(): void {
    this.live = false;
    this.x = this.z = this.dx = this.dz = this.fore = this.side = this.tension = 0;
    this.rate = this.legs = this.shoulders = 0;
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
    // The elbows take the opening shock first. The knees go slack
    // later and swing back as the load comes off the arms. The fall
    // speed alone cannot tell whether the cloth has filled.
    const load = clamp((y - 5) / 35, 0, 1);
    this.vx = v.x; this.vy = v.y; this.vz = v.z;
    // The body follows some of the drive directly through the shoulders.
    // Limit the remaining angle by how far he can tuck either knee.
    const n = Math.ceil(dt * 120), h = dt / n;
    const rise = 1 - Math.exp(-h * 13), restore = RESTORE + Math.min(45,y) / LENGTH;
    for (let i = 0; i < n; i++) {
      this.shoulders += rise * (load - this.shoulders);
      this.rate += h * (182 * (this.shoulders - this.legs) - 19 * this.rate);
      this.legs = clamp(this.legs + h * this.rate, 0, 1);
      this.dx += h * (-.248 * ax - restore * this.x - DAMPING * this.dx);
      this.dz += h * (-.248 * az - restore * this.z - DAMPING * this.dz);
      this.x = clamp(this.x + h * this.dx, -.49, .49);
      this.z = clamp(this.z + h * this.dz, -.49, .49);
    }
    this.fore = this.x * sin + this.z * cos;
    this.side = this.x * cos - this.z * sin;
  }
}
