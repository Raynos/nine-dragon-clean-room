import type { SpringCamera } from '../../src/actors/camera';
import { Eyes, underGrip } from '../../src/actors/eyes';
import type { MoveState } from '../../src/actors/mover';
import type { Vec } from '../../src/core/hook';
import type { Fighter } from '../../src/combat/fighter';
import { angDiff, clamp, damp, smooth } from '../../src/core/rng';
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
  private rise = 0;
  private readonly palm = { x:0,y:0,z:0 };
  inside = false;

  toggle(): void { this.chosen = !this.chosen; }

  /** Last solved palm relative to its own root. Using the current feet
   * with the previous hand would add a frame of speed to the angle. */
  followGrip(weight: number, origin: Vec, matrix: readonly number[]): void {
    this.rise = weight;
    this.palm.x = matrix[12]-origin.x;
    this.palm.y = matrix[13]-origin.y;
    this.palm.z = matrix[14]-origin.z;
  }

  begin(mode: MoveState, free: boolean, combat: boolean, through = this.chosen): boolean {
    this.suspended = mode === 'glide' || mode === 'dive';
    return this.inside = through && free && !combat &&
      (mode === 'move' || mode === 'dodge' || this.suspended);
  }

  /** Turn under the handle, or step around on foot, keeping a little
   * shoulder lead in the direction of travel. Never steer the controls. */
  bearing(facing: number, cut?: Fighter['act']): number {
    if (!this.inside) return facing;
    const forward = this.eyes.look.yaw + Math.PI;
    if (this.suspended) return forward + .19*Math.sin(facing-forward);
    if (!this.planted) return facing;
    const shoulders = forward + .21*Math.sin(facing-forward);
    if (cut?.pitch === undefined) return shoulders;
    // A sidestep may take him left or right, but his shoulders have
    // committed through the blow. His eyes can already turn to the next.
    const release = cut.move.wind + cut.move.active;
    const weight = smooth(0,.067,cut.t)*smooth(cut.move.end,release,cut.t);
    return shoulders + weight*angDiff(shoulders,cut.yaw);
  }

  lens(loan: Lens | null, cam: Arm, feet: Vec, dt: number, grounded: boolean, aspect: number, gaze?: number | null): Lens {
    const rise = this.rise;
    this.rise = 0;
    this.planted = grounded;
    if (this.inside && !loan) {
      // A swipe takes over at this exact pitch. Letting the nod unwind
      // against the finger feels like a second player moving the lens.
      if (gaze === null && this.nod) {
        cam.pitch = clamp(cam.pitch+this.nod,-1.35,1.3);
        this.nod = 0;
      }
      let want = gaze ?? 0;
      if (this.suspended && rise && gaze != null && this.palm.y > 1.67) {
        const target = underGrip(this.palm,cam.yaw,aspect)-cam.pitch;
        want += rise*(target-want);
      }
      const to = damp(this.nod,want,8,dt);
      this.nod += clamp(to-this.nod,-dt*1.85,dt*1.85);
      const look = this.eyes.look;
      look.yaw = cam.yaw;
      look.pitch = clamp(cam.pitch+this.nod,-1.35,1.3);
      return this.eyes.step(dt,feet,look,grounded,aspect,cam.shakes,this.suspended);
    }
    this.inside = false;
    this.nod = 0;
    this.eyes.reset();
    return loan ?? { eye: cam.eye, look: cam.look, roll: cam.roll, fov: cam.fov, near: cam.near, hero: cam.heroShown };
  }
}
