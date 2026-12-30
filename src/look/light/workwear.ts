// A short spell of duty in the open, then out of the rain. The same
// water stays with the clothes, the hard hat and every size of the head.
import type { Object3D } from 'three/webgpu';
import type { Hero } from '../../hero/hero';
import { wornIn } from './wet-clothes';

const worn = new WeakMap<Object3D, Workwear>();
// The duty guard changes skeletons between free play and the rescue.
type Damp = { shell: number; brow: number; coat: number };
const onDuty = new WeakMap<Object3D, Damp>();
const officer = new WeakMap<Object3D, Damp>();
export const workwear = (on?: Object3D | null): Workwear | undefined => on ? worn.get(on) : undefined;

export class Workwear {
  readonly coat = { value: 0 };
  shell = 0;
  brow = 0;
  private inside = false;
  private shift?: Damp;

  /** Height of the centre of the peak above the eyes in mm. */
  constructor(body: Hero, shell: Object3D | null, public peak: number) {
    worn.set(body.group, this);
    if (shell) worn.set(shell, this);
    for (const u of body.uniforms) u.wet = this.coat;
  }

  /** At the change of cast keep the rain that hit the previous uniform.
   * A new scene starts dry, even when a warmed body is reused. */
  duty(scene: Object3D, who: 'ho' | 'zhen' = 'ho'): void {
    const duty = who === 'ho' ? onDuty : officer;
    let state = duty.get(scene);
    if (!state) duty.set(scene, state = { shell: 0, brow: 0, coat: 0 });
    this.shift = state;
    this.shell = state.shell;
    this.brow = state.brow;
    this.coat.value = state.coat;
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
    if (this.shift) {
      this.shift.shell = this.shell;
      this.shift.brow = this.brow;
      this.shift.coat = this.coat.value;
    }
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
