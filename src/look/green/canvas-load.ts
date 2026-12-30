import { Vector4 } from 'three/webgpu';
import { canvasRate } from '../../core/canvas-roof';
import type { Vec } from '../../core/hook';

/** A load stays where the boot pushed, even as that leg comes up. */
class Boot extends Vector4 {
  speed = 0;
  constructor() { super(0, 0, 0, 0); }
  clear(): void { this.w = this.speed = 0; }
  far(p: Vec): boolean {
    return Math.abs(this.x - p.x) > 3 || Math.abs(this.z - p.z) > 3 || Math.abs(this.y - p.y) > 2;
  }
  press(at: Vec | undefined, load: number, c: number, s: number, drag: number, pull: number): void {
    if (at) {
      if (this.far(at)) this.clear();
      this.x = at.x; this.y = at.y; this.z = at.z;
    } else {
      if (Math.abs(this.w) < 1e-7 && Math.abs(this.speed) < 1e-6) { this.clear(); return; }
      load = 0;
    }
    const delta = this.w - load;
    this.w = load + c * delta + s * (this.speed + drag * delta);
    this.speed = c * this.speed - s * (drag * this.speed + pull * delta);
  }
}

/** Canvas under the two boots. Analytic damped oscillators keep the
 * first trough and rebound the same at different drawing rates. Water
 * adds inertia and damps the rebound. Each w is a fraction of the
 * travel between the loose folds and their supporting battens. */
export class CanvasLoad {
  readonly left = new Boot();
  readonly right = new Boot();

  step(dt: number, wet: number, carried: number, left?: Vec, right?: Vec): void {
    if (left && this.right.far(left)) this.right.clear();
    if (right && this.left.far(right)) this.left.clear();
    if (!left && !right && this.left.w === 0 && this.right.w === 0) return;
    const load = (.84 + .19 * carried) * (left && right ? .76 : 1);
    const drag = 15 + 7 * wet, rate = canvasRate(wet), pull = drag * drag + rate * rate;
    const decay = Math.exp(-drag * dt), s = decay * Math.sin(rate * dt) / rate, c = decay * Math.cos(rate * dt);
    this.left.press(left, load, c, s, drag, pull);
    this.right.press(right, load, c, s, drag, pull);
  }
}
