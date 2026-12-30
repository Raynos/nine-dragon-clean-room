// A short spell of duty in the open, then out of the rain. The same
// water stays with the clothes, the hard hat and every size of the head.
import type { Object3D } from 'three/webgpu';
import type { Hero } from '../../hero/hero';
import { wornIn } from './wet-clothes';

const worn = new WeakMap<Object3D, Workwear>();
export const workwear = (on?: Object3D | null): Workwear | undefined => on ? worn.get(on) : undefined;

export class Workwear {
  readonly coat = { value: 0 };
  shell = 0;
  brow = 0;
  private inside = false;

  /** Height of the centre of the peak above the eyes in mm. */
  constructor(body: Hero, shell: Object3D, public peak: number) {
    worn.set(body.group, this);
    worn.set(shell, this);
    for (const u of body.uniforms) u.wet = this.coat;
  }

  /** Back on the roof, water beads on the lacquer before the canvas
   * darkens. Water runs off his brow first when the rain stops. */
  outside(dt: number, scene: Object3D): void {
    const rain = wornIn(scene)?.falling;
    if (!dt || rain === undefined) return;
    const seek = (at: number, to: number, wet: number, dry: number) =>
      at + (to - at) * -Math.expm1(-dt / (to > at ? wet : dry));
    this.shell = seek(this.shell, Math.min(1, rain * 1.44), .38, 24);
    this.brow = seek(this.brow, Math.min(.39, rain * .44), 1.2, 15);
    this.coat.value = seek(this.coat.value, Math.min(.94, rain * .96), 3.2, 78);
  }

  draw(dt: number, frame: Object3D): void {
    if (dt <= 0) return;
    if (!this.inside) {
      // The local frame of the car can be staged before it joins the
      // city. Wait for the weather there, even in a dry spell.
      for (let o: Object3D | null = frame; o; o = o.parent) {
        const weather = wornIn(o);
        if (!weather) continue;
        const rain = weather.falling;
        this.coat.value = Math.min(.94, rain * .82);
        this.shell = Math.min(1, rain * 1.44);
        this.brow = Math.min(.39, rain * .44);
        this.inside = true;
        break;
      }
    }
    if (this.coat.value) {
      this.shell *= Math.exp(-dt / 24);
      this.coat.value *= Math.exp(-dt / 78);
      this.brow *= Math.exp(-dt / 15);
      if (this.coat.value < .001) this.coat.value = this.shell = this.brow = 0;
    }
  }
}
