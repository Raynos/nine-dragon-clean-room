import type { SpringCamera } from '../../src/actors/camera';
import { Eyes } from '../../src/actors/eyes';
import type { MoveState } from '../../src/actors/mover';
import type { Vec } from '../../src/core/hook';
import { clamp, damp } from '../../src/core/rng';
import type { Lens } from './types';

type Arm = Pick<SpringCamera,'eye'|'look'|'yaw'|'pitch'|'roll'|'fov'|'near'|'heroShown'|'shakes'>;

/** Keep the player's choice while a conversation, a fight, a climb or
 * the bow borrows the lens. The spring arm runs in the background. */
export class Viewpoint {
  readonly eyes = new Eyes();
  private chosen = false;
  private suspended = false;
  private nod = 0;
  inside = false;

  toggle(): void { this.chosen = !this.chosen; }

  begin(mode: MoveState, free: boolean, combat: boolean): boolean {
    this.suspended = mode === 'glide' || mode === 'dive';
    return this.inside = this.chosen && free && !combat &&
      (mode === 'move' || mode === 'dodge' || this.suspended);
  }

  /** Turn under the handle when looking across a bank. Keep a little
   * shoulder lead in the direction of travel. Never steer the controls. */
  bearing(facing: number): number {
    if (!this.inside || !this.suspended) return facing;
    const forward = this.eyes.look.yaw + Math.PI;
    return forward + .19*Math.sin(facing-forward);
  }

  lens(loan: Lens | null, cam: Arm, feet: Vec, dt: number, grounded: boolean, aspect: number, gaze?: number | null): Lens {
    if (this.inside && !loan) {
      // A swipe takes over at this exact pitch. Letting the nod unwind
      // against the finger feels like a second player moving the lens.
      if (gaze === null && this.nod) {
        cam.pitch = clamp(cam.pitch+this.nod,-1.35,1.3);
        this.nod = 0;
      }
      const lens = this.eyes.step(dt,feet,cam,grounded,aspect,cam.shakes);
      const to = damp(this.nod,gaze ?? 0,8,dt);
      this.nod += clamp(to-this.nod,-dt*1.85,dt*1.85);
      lens.look.pitch = clamp(cam.pitch+this.nod,-1.35,1.3);
      return lens;
    }
    this.inside = false;
    this.nod = 0;
    this.eyes.reset();
    return loan ?? { eye: cam.eye, look: cam.look, roll: cam.roll, fov: cam.fov, near: cam.near, hero: cam.heroShown };
  }
}
