import { Breathing } from '../move/breathing';
import type { Vec3 } from './types';
import type { Moves, Out } from './body-sounds';

/** Close body Foley. Sleeves follow a direction change faster than the
 * hem does. Breath follows his work more slowly and continues at rest. */
export class Effort {
  private vx = 0; private vz = 0;
  private cloth = 0;
  readonly breath = new Breathing();

  constructor(private readonly out: Out, private readonly mouth?: () => Vec3) {}

  reset(h: Moves): void {
    this.vx = h.vel.x; this.vz = h.vel.z; this.cloth = 0;
    this.breath.reset();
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
    const cue = this.breath.step(dt,work*(1+.6*load),push);
    if (!cue) return;
    const pos3 = this.mouth?.() ?? { x: pos.x, y: pos.y + 1.56, z: pos.z };
    const effort = this.breath.effort;
    if (cue === 'out') {
      this.out.play('duel_breath', { pos: pos3, pitch: .93 + .14*effort, spread: .86, volume: .011 + .06*effort });
    } else {
      this.out.play('inhale', { pos: pos3, pitch: .95 + .1*effort, volume: .065 + .22*effort });
    }
  }
}
