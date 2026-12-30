import { clamp } from '../core/rng';
import type { Moves, Out } from './body-sounds';

/** Close body Foley. Sleeves follow a direction change faster than the
 * hem does. Breath follows his work more slowly and continues at rest. */
export class Effort {
  private vx = 0; private vz = 0;
  private cloth = 0;
  private work = 0; private next = 0; private release = false;

  constructor(private readonly out: Out) {}

  reset(h: Moves): void {
    this.vx = h.vel.x; this.vz = h.vel.z; this.cloth = 0;
    this.work = this.next = 0; this.release = false;
  }

  private brush(h: Moves, volume: number, delay: number): void {
    const { x, y, z } = h.pos;
    this.out.play('coat', { pos: { x, y: y + 1.1, z }, volume, delay, pitch: 1 - .2 * (h.heavy ?? 0) });
    this.cloth = 0;
  }

  /** A quieter flap on the backswing of a stride, between contacts. */
  stride(h: Moves, speed: number): void {
    if (this.cloth > .46 && speed > 2.8) this.brush(h, Math.min(.28, .034 * speed), .088);
  }

  update(dt: number, h: Moves, pace: number, push: boolean, landing: number): void {
    const { st, vel, pos, grounded } = h, load = h.heavy ?? 0;
    if (st === 'dead') { this.reset(h); return; }
    this.cloth += dt;
    const diff = Math.hypot(vel.x - this.vx, vel.z - this.vz), k = 1 - Math.exp(-7.5 * dt);
    this.vx += (vel.x - this.vx) * k; this.vz += (vel.z - this.vz) * k;
    const pulling = st === 'climb' || st === 'mantle', running = st === 'wallrun' || (grounded && st === 'move');
    if (this.cloth > .2 && (landing || push || (running && diff > 2.65))) {
      this.brush(h, Math.min(.84, .37 + .043 * diff + .044 * landing), landing ? .05 : .019);
    }
    // Moving platforms and free flight cost no effort. Tighten the
    // intervals as his pulse rises, letting the exhale finish on release.
    const work = pulling ? .65 + .08 * Math.min(3, Math.abs(vel.y)) : running ? (pace - 2.4) / 4.5 : 0;
    const want = clamp(work * (1 + .6 * load), 0, 1);
    this.work += (want - this.work) * (1 - Math.exp(-dt / (want > this.work ? 4.3 : 5.4)));
    if (push) this.work = Math.min(1, this.work + .08);
    this.next -= dt;
    if (this.next > 0 || (!this.release && this.work < .29)) { this.next = Math.max(0, this.next); return; }
    const pos3 = { x: pos.x, y: pos.y + 1.56, z: pos.z };
    const period = 2.59 - 1.22 * this.work;
    if (this.release) {
      this.out.play('duel_breath', { pos: pos3, pitch: .93 + .14 * this.work, spread: .86, volume: .011 + .06 * this.work });
      this.next += period * .59;
    } else {
      this.out.play('inhale', { pos: pos3, pitch: .95 + .1 * this.work, volume: .065 + .22 * this.work });
      this.next += period * .41;
    }
    this.release = !this.release;
  }
}
