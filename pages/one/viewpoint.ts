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
  private planted = false;
  private nod = 0;
  inside = false;

  toggle(): void { this.chosen = !this.chosen; }

  begin(mode: MoveState, free: boolean, combat: boolean, through = this.chosen): boolean {
    this.suspended = mode === 'glide' || mode === 'dive';
    return this.inside = through && free && !combat &&
      (mode === 'move' || mode === 'dodge' || this.suspended);
  }

  /** Turn under the handle, or step around on foot, keeping a little
   * shoulder lead in the direction of travel. Never steer the controls. */
  bearing(facing: number): number {
    if (!this.inside) return facing;
    const forward = this.eyes.look.yaw + Math.PI;
    if (this.suspended) return forward + .19*Math.sin(facing-forward);
    return this.planted ? forward + .21*Math.sin(facing-forward) : facing;
  }

  lens(loan: Lens | null, cam: Arm, feet: Vec, dt: number, grounded: boolean, aspect: number, gaze?: number | null): Lens {
    this.planted = grounded;
    if (this.inside && !loan) {
      // A swipe takes over at this exact pitch. Letting the nod unwind
      // against the finger feels like a second player moving the lens.
      if (gaze === null && this.nod) {
        cam.pitch = clamp(cam.pitch+this.nod,-1.35,1.3);
        this.nod = 0;
      }
      const to = damp(this.nod,gaze ?? 0,8,dt);
      this.nod += clamp(to-this.nod,-dt*1.85,dt*1.85);
      const look = this.eyes.look;
      look.yaw = cam.yaw;
      look.pitch = clamp(cam.pitch+this.nod,-1.35,1.3);
      return this.eyes.step(dt,feet,look,grounded,aspect,cam.shakes);
    }
    this.inside = false;
    this.nod = 0;
    this.eyes.reset();
    return loan ?? { eye: cam.eye, look: cam.look, roll: cam.roll, fov: cam.fov, near: cam.near, hero: cam.heroShown };
  }
}
