// Shared measurements for the drawing and solid, including the angled side beyond the pier.
// Square faces are paired with a foot in the physics world. Fine hardware lives on those faces.
import type { Solid } from '../../core/place';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { BRASS, p, painted, plain } from '../../look/things/make';

export const IRON = painted([.057, .094, .099], { wet: .64, grime: .9 });
export const JADE = p('metal-green', [.58, .95, .91], { wet: .6, grime: .47 });
export const FLAME = p('metal-flaking', [1.34, .48, .31], { wet: .64, grime: .78 });
export const TILE = p('tile-worn', [.93, .98, 1.05], { wet: .74, grime: .62 });
export const WOOD = p('wood-dark', [1.35, .96, .7], { wet: .42, grime: .68 });
export const PLANK = p('wood-planks', [1.18, .92, .78], { wet: .4, grime: .8 });
export const PLASTER = p('plaster-teal', [.83, .93, .89], { grime: .6 });
export const BRICK = p('tile-brown', [1.21, .91, .72], { wet: .58 });
export const SHEET = p('metal-sheet', [.51, .64, .64], { wet: .7 });
export const SILK = plain([.72, .096, .042], { wet: .24 });
export const MILK = plain([.88, .78, .56], { wet: .38 });
export const BLUE = plain([.046, .19, .26], { wet: .28 });
export const INK = plain([.035, .027, .022]);
export const WARM = [1, .625, .34] as const;

export class Frame {
  readonly s = new Shape();
  readonly wet = new Shape();
  readonly bodies: Solid[] = [];
  readonly shade: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }[] = [];
  constructor(readonly phone: boolean) {}

  body(center: V3, size: V3, deg = 0, floor = false, dark = false): void {
    const [x, y, z] = center, [w, h, d] = size, yaw = deg * Math.PI / 180;
    const b = { x, y, z, hx: w / 2, hy: h / 2, hz: d / 2 };
    this.bodies.push({ ...b, tone: floor ? 'floor' : 'wall',
      ...(deg ? { rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } } : {}) });
    if (dark) this.shade.push({ ...b, yaw });
  }

  block(lo: V3, hi: V3, paint: Paint, floor = false, dark = false, top?: Paint): void {
    const [x, y, z] = lo, w = hi[0] - x, h = hi[1] - y, d = hi[2] - z;
    this.body([x + w / 2, y + h / 2, z + d / 2], [w, h, d], 0, floor, dark);
    this.s.box(lo, hi, paint, { top });
  }

  /** Light iron guard with a toe board to keep the crockery in. The top lands at 1.12 m. */
  rail(start: V3, end: V3, skin = JADE, height = 1.12): void {
    const [x, y, z] = start, dx = end[0] - x, dz = end[2] - z, run = Math.hypot(dx, dz);
    const turn = -Math.atan2(dz, dx) * 180 / Math.PI, count = Math.ceil(run / 1.41), s = this.s;
    this.body([x + dx / 2, y + height / 2, z + dz / 2], [run, height, .112], turn);
    s.at(start, turn, () => {
      s.box([0, 0, -.056], [run, .145, .056], IRON);
      s.box([0, .485, -.025], [run, .53, .025], skin);
      s.box([0, 1.04, -.058], [run, 1.12, .058], skin, { top: WOOD });
      for (let i = 0; i <= count; i++) {
        const a = i * run / count;
        s.box([a - .046, .12, -.048], [a + .046, 1.04, .048], skin);
        if (!this.phone) s.box([a - .052, .91, -.054], [a + .052, .935, .054], BRASS);
      }
      for (let i = 0; i < count; i++) {
        const a = (i + .5) * run / count;
        s.box([a - .018, .145, -.015], [a + .018, .485, .015], IRON);
      }
    });
  }
}
