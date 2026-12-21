// The opening awning discharges over one running joint in the paving.
// The pipe, the droplets, the disturbed reflection and the grate all share it.
import * as T from 'three/webgpu';
import { If } from 'three/tsl';
import type { Vec } from '../core/hook';
import { SQUARE_Y } from '../ground/atlas';
import { Fn, abs, clamp, dot, float, length, max, mix, smoothstep, uniform, vec2, vec4 } from './tsl';

export const OUTLET = { x: -100.27, z: -30.6, y: 2.491, floor: .03, run: 1.428 } as const;
export const FALL = Math.sqrt(2 * (OUTLET.y - OUTLET.floor) / 9.81);
export const BEAT = FALL / 2;
const LIFE = .49;
type Contact = Vec & { planted: boolean };
type Node = any;

/** One live impulse. A foot held on the same tread can't start it twice. */
export class PavingWater {
  readonly boot = new T.Vector4(0, 0, 0, 1);
  readonly gutter = new T.Vector2();
  private mask = -1;
  private last = -1;
  private at = -1;

  step(time: number, feet: { L: Contact; R: Contact }, sole: number, visible: boolean) {
    if (time < this.last || time - this.last > .4) {
      this.mask = -1;
      this.at = -1;
    }
    this.last = time;
    const mask = +feet.L.planted + 2 * +feet.R.planted;
    const landed = mask & ~this.mask;
    if (visible && landed) {
      const foot = landed & 1 ? feet.L : feet.R;
      this.boot.set(foot.x, foot.y - sole, foot.z, 0);
      this.at = time;
    }
    this.mask = visible ? mask : -1;
    this.boot.w = this.at < 0 ? 1 : Math.min(1, (time - this.at) / LIFE);
  }
}

// A narrow moving crease with a smaller returning edge. No extra mirror,
// texture or geometry on the paving. w is the normalized age of the wave.
function wave(d: Node, r: Node, age: Node, travel: number, width: number) {
  const t = r.sub(age.mul(travel)).div(width);
  const edge = max(float(0), float(1).sub(abs(t)));
  return d.div(r.add(.001)).mul(edge.mul(t).mul(age.oneMinus()).mul(1.1));
}

/** xy are the normal deflection, z collects water and w shelters stone. */
export function ripples(P: Node, detail: Node, water: PavingWater): Node {
  const b = uniform(water.boot), leak = uniform(water.gutter);
  const { x, z, floor, run } = OUTLET;
  return Fn(() => {
    const result = vec4(0).toVar();
    const off = P.xz.sub(b.xz);
    If(b.w.lessThan(1).and(abs(P.y.sub(b.y)).lessThan(.089)).and(dot(off, off).lessThan(.37)), () => {
      result.xy.assign(wave(off, length(off), b.w, .54, .072));
    });
    const d = P.xz.sub(vec2(x,z));
    const box = abs(d.sub(vec2(-2.6,-.57)));
    If(abs(P.y.sub(SQUARE_Y + floor)).lessThan(.045).and(box.x.lessThan(4.67)).and(box.y.lessThan(1.61)), () => {
      const chip = detail.sub(.5);
      const cover = smoothstep(-.47, -.13, d.y.add(chip.mul(.1))).oneMinus()
        .mul(smoothstep(-6.97,-6.47,d.x)).mul(smoothstep(.36,.64,d.x).oneMinus())
        .mul(smoothstep(-2.13,-1.76,d.y));
      result.w.assign(cover);
      const seam = length(vec2(d.x.sub(clamp(d.x, 0, run)), d.y));
      const r = length(d);
      const pool = smoothstep(.228, .435, r.add(chip.mul(.196))).oneMinus();
      const line = smoothstep(.056, .145, seam.add(chip.mul(.098))).oneMinus();
      result.z.assign(max(pool,line).mul(mix(float(.065),float(1),leak.x)));
      result.xy.addAssign(wave(d, r, leak.y, .258, .047).mul(leak.x));
    });
    return result;
  })();
}
