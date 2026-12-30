import type { SpringCamera } from '../../src/actors/camera';
import { Eyes } from '../../src/actors/eyes';
import type { MoveState } from '../../src/actors/mover';
import type { Vec } from '../../src/core/hook';
import type { Lens } from './types';

type Arm = Pick<SpringCamera,'eye'|'look'|'yaw'|'pitch'|'roll'|'fov'|'near'|'heroShown'|'shakes'>;

/** Keep the player's choice while a conversation, a fight, a climb or
 * the bow borrows the lens. The spring arm runs in the background. */
export class Viewpoint {
  readonly eyes = new Eyes();
  private chosen = false;
  inside = false;

  toggle(): void { this.chosen = !this.chosen; }

  begin(mode: MoveState, free: boolean, combat: boolean): boolean {
    return this.inside = this.chosen && free && !combat &&
      (mode === 'move' || mode === 'dodge' || mode === 'glide' || mode === 'dive');
  }

  lens(loan: Lens | null, cam: Arm, feet: Vec, dt: number, grounded: boolean, aspect: number): Lens {
    if (this.inside && !loan) return this.eyes.step(dt,feet,cam,grounded,aspect,cam.shakes);
    this.inside = false;
    this.eyes.reset();
    return loan ?? { eye: cam.eye, look: cam.look, roll: cam.roll, fov: cam.fov, near: cam.near, hero: cam.heroShown };
  }
}
