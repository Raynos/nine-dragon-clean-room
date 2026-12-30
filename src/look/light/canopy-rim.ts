import { Vector3, type Scene } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Hero } from '../../hero/hero';
import { SHADE } from '../../hero/props';
import { movingShelter } from './moving-shelter';

/** Read the flexed rib tips from the mesh attached to the right palm.
 * The footprint is the circle of equal area through the scallops. */
export class CanopyRim {
  readonly tips = Array.from({ length: SHADE.ribs }, () => new Vector3());
  readonly centre = new Vector3();
  readonly velocity = new Vector3();
  readonly air = new Vector3();
  radius = 0;
  private readonly shelter;
  constructor(scene: Scene) { this.shelter = movingShelter(scene); }
  follow(body: Hero, velocity: Vec): void {
    this.air.copy(body.wind);
    const shade = body.umbrella;
    if (!shade?.visible || !body.group.visible || body.anim.umbrella < .14) {
      if (this.radius) this.shelter.canopy(this.centre, 0, this.velocity);
      this.radius = 0;
      return;
    }
    this.velocity.copy(velocity);
    const p = shade.geometry.getAttribute('position');
    this.centre.set(0, 0, 0);
    for (let i = 0; i < this.tips.length; i++) {
      const tip = this.tips[i].fromBufferAttribute(p, shade.frame.layout.tips[i]).applyMatrix4(shade.matrixWorld);
      this.centre.add(tip);
    }
    this.centre.multiplyScalar(1 / this.tips.length);
    let area = 0;
    for (let i = 0; i < this.tips.length; i++) {
      const a = this.tips[i], b = this.tips[(i+1) % this.tips.length];
      area += (a.x - this.centre.x)*(b.z - this.centre.z) - (a.z - this.centre.z)*(b.x - this.centre.x);
    }
    this.radius = Math.sqrt(Math.abs(area) / (2 * Math.PI));
    this.shelter.canopy(this.centre, this.radius, velocity);
  }
}
