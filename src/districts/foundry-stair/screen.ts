// This fire wall belongs to the houses (group 5052) beside the stair,
// so the stair-only extraction omits it. The district cover hides the
// original face. Every surface below fits inside the existing wall.
import type { Paint, Shape } from '../../look/parts/shape';

export const screen = { group: '5052', x: -198.792, y: 71.417, z: 192.381, across: 3.5, high: 7.9165, depth: .5, turn: -4.824 };
const brick: Paint = { scan: 'concrete-stained', tint: [1.04, .84, .78], wet: .57, grime: .86 };
const tile: Paint = { scan: 'tile-worn', tint: [1.04, 1.16, 1.22], wet: .8, grime: .59 };
const rust: Paint = { scan: 'metal-flaking', tint: [1.22, .47, .23], wet: .49, grime: .6 };
const iron: Paint = { scan: 'metal-green', tint: [.51, .61, .56], wet: .6, grime: .83 };
const tin: Paint = { scan: 'roof-tin', tint: [.62, .66, .66], wet: .64, grime: .74, turn: true };
const chalk: Paint = { scan: 'plain', tint: [.82, .74, .61], grime: .42 };
const dark: Paint = { scan: 'plain', tint: [.033, .039, .044], wet: .42 };
function panel(s: Shape, a: number, y: number, w: number, h: number, out: number, p: Paint): void {
  s.box([a - w / 2, y, .407], [a + w / 2, y + h, out], p, { skip: 'z' });
}
function vent(s: Shape, x: number, y: number, w: number, phone: boolean) {
  panel(s, x, y, w, .79, .441, dark);
  for (let i = 0; i < 5; i++) {
    const low = y + .151 * i;
    s.quad([x - w / 2, low, .487], [x + w / 2, low, .487],
      [x + w / 2, low + .101, .445], [x - w / 2, low + .101, .445], i === 2 ? rust : iron);
  }
  for (const e of [-1, 1]) panel(s, x + e * w / 2, y - .05, .077, .91, .497, iron);
  panel(s, x, y + .79, w + .18, .08, .496, tin);
  if (!phone) panel(s, x, y - .044, .033, .834, .493, rust);
}
function face(s: Shape, out: boolean, phone: boolean) {
  for (let j = 0; j < 3; j++) {
    const y = j * 5.11;
    panel(s, 0, y, 6.747, 1.15, .433, j === 0 ? tile : brick);
    panel(s, 0, y + 1.153, 6.705, .087, .459, out ? rust : iron);
    panel(s, 0, y + 4.656, 6.732, .253, .473, tin);
    const a = (out ? 1 : -1) * (j % 2 ? -1.687 : 1.687);
    vent(s, a, y + 2.276, 2.124, phone);
    vent(s, -a, y + 3.131, 1.284, phone);
    // Four tie plates at each return, two next to the covered stair.
    for (const x of [-3.12, 0, 3.12]) {
      panel(s, x, y - .016, x ? .127 : .093, 5.104, .478, iron);
      for (const k of [1.321, 4.244]) {
        panel(s, x, y + k, .251, .291, .485, rust);
        s.tube([[x, y + k + .146, .483], [x, y + k + .146, .499]], .07, iron, 6, true);
      }
    }
    if (!j) {
      panel(s, -a, 1.56, .93, .801, .454, iron);
      for (const d of [-.285, 0, .285]) panel(s, -a + d, 1.827, .215, .445, .469, d ? chalk : rust);
      if (!phone) for (let i = 0; i < 3; i++)
        panel(s, -a, 1.618 + i * .051, i === 2 ? .711 : .396, .023, .465, chalk);
    }
  }
}
export function fireScreen(s: Shape, phone: boolean): void {
  const { x, y, z, turn, high, across, depth } = screen;
  s.at([x, y, z], turn, () => {
    s.box([-across, -high, -.414], [across, high, .414], brick, { skip: 'xXyY' });
    for (const e of [-1, 1]) {
      const a = e * (across - .062);
      s.box([a - .062, -high, -depth], [a + .062, high, depth], iron);
      s.at([0, 64 - y, 0], e < 0 ? 180 : 0, () => face(s, e > 0, phone));
    }
    s.box([-3.373, -high, -.475], [3.373, 64.018 - y, .475], iron);
    s.box([-3.373, high - .197, -.492], [3.373, high, .492], rust);
  });
}
