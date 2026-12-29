// At the Red Door end, six bunks ride the old girder. Beyond them is an open changing bay
// inside the trellis. Its back wall, two entrances and clothing are visible from the lower roofs.
import { hash2 } from '../../core/rng';
import { BRASS, can, dye, p, plain, wire } from '../../look/things/make';
import type { V3 } from '../../look/parts/shape';
import { BLUE, BRICK, FLAME, Frame, IRON, JADE, MILK, PLANK, PLASTER, SHEET, SILK, WOOD } from './kit';
import { lamp } from './kitchen';
import { BED, bend, HIGH } from './site';

const WALL = p('concrete-boards', [.83, .77, .67], { grime: .6 });
const WARM = plain([.74, .47, .217], { glow: .131 });
const GREEN = plain([.092, .22, .09], { wet: .6 });
const MATTRESS = p('plaster-pink', [.94, .95, .83], { grime: .3 });

function beds(f: Frame): void {
  const { s } = f;
  f.block([87.63, HIGH, -4.51], [94.24, HIGH + 3.21, -4.32], WALL, false, true);
  for (const x of [87.63, 94.08]) f.block([x, HIGH, -4.32], [x + .157, HIGH + 3.21, -2.77], PLASTER, false, true);
  f.block([87.38, HIGH + 3.22, -4.75], [94.52, HIGH + 3.46, -2.34], JADE, true, true, SHEET);
  f.block([87.78, HIGH + .02, -4.33], [94.078, HIGH + .319, -3.03], WOOD, false, false);
  f.body([90.93, HIGH + 1.477, -3.66], [6.28, 2.368, 1.38]);
  // Cut into the front plane, so there is a real pocket between the glass, rails and folded bedding.
  s.at([87.79, HIGH, -3.03], 0, () => {
    for (let i = 0; i <= 3; i++) s.box([2.09 * i - .048, .02, -.003], [2.09 * i + .048, 3.23, .22], JADE);
    for (let i = 0; i < 3; i++) {
      const x = i * 2.09 + .056;
      for (let j = 0; j < 2; j++) {
        const y = .405 + j * 1.146;
        s.box([x, y - .102, -1.29], [x + 1.973, y, .323], WOOD, { top: PLANK });
        s.box([x, y, -1.29], [x + 1.973, y + .98, -1.26], i === j ? WARM : BLUE);
        for (let n = 0; n < 6; n++) {
          const left = (i + j) % 2 === 0, a = left ? 1.96 - .176 * (n + 1) : n * .248;
          s.box([x + a, y + .012, .233 + n % 2 * .017], [x + a + (left ? .168 : .241), y + .97, .263 + n % 2 * .017], dye(SHEET, .77 + .28 * hash2(i + 3 * j, n)));
        }
        s.box([x + .057, y, -1.18], [x + 1.91, y + .153, .225], MATTRESS);
        const open = x + ((i + j) % 2 ? 1.51 : .084);
        s.box([open, y + .153, -.75], [open + .381, y + .277, .203], MILK);
        s.box([x + .144, y + .89, .323], [x + .256, y + 1.063, .348], i === j ? SILK : MILK);
        for (let k = 0; k < 2; k++) {
          const a = x + .52 + k * .166;
          s.box([a, .034 + j * .147, .213], [a + .124, .123 + j * .147, .504], IRON, { top: i === 2 ? BLUE : BRICK });
        }
      }
      for (let j = 0; j < 6; j++) s.box([x, 2.672 + .084 * j, -.409], [x + 1.973, 2.72 + .084 * j, .217], IRON, { top: BRASS });
      s.box([x, .12, -1.566], [x + 1.973, 2.83, -1.481], PLASTER);
      for (let j = 0; j < 5; j++) s.box([x, 1.735 + .144 * j, -1.664], [x + 1.91, 1.83 + .144 * j, -1.562], JADE);
    }
    s.tube([[-.11, 3.177, .408], [6.438, 3.177, .408]], .055, FLAME, 8, true);
    s.tube([[5.667, 3.18, .432], [5.667, 2.71, .432]], .016, IRON);
    lamp(s, [5.667, 2.45, .432]);
    s.box([4.31, 1.057, .349], [5.326, 1.811, .401], FLAME);
    for (let i = 0; i < 6; i++) {
      const a = 4.36 + i * .157;
      s.box([a, 1.158 - hash2(i, 659) * .07, .407], [a + .13, 1.698, .419], i === 5 ? MILK : BLUE);
      s.box([a + .027, 1.553, .42], [a + .104, 1.612, .426], i === 5 ? IRON : MILK);
    }
  });
}

export function east(f: Frame): void {
  beds(f);
  const { s, phone } = f, yaw = BED.turn;
  function block(x: number, y: number, z: number, w: number, h: number, d: number, skin = WOOD, floor = false): void {
    const q = bend(8 + x, z);
    f.body([q.x, HIGH + y, q.z], [w, h, d], yaw, floor, h > 2 || floor);
    s.box([x - w / 2, y - h / 2, z - d / 2], [x + w / 2, y + h / 2, z + d / 2], skin);
  }
  const centre = bend(8, 0);
  s.at([centre.x, HIGH, centre.z], yaw, () => {
    // A timber ventilator above, an opening from both directions below.
    block(0, 1.514, -3.56, 6.2, 3.028, .179, PLASTER);
    block(0, 3.12, -2.401, 6.78, .184, 2.987, JADE, true);
    block(-2, .277, -3.079, 1.969, .554, .644);
    block(1.74, .427, -3.09, 2.394, .854, .69, BRICK);
    for (const side of [-1, 1]) {
      block(side * 3.056, 1.522, -1.661, .159, 3.044, .159, JADE);
      block(side * 3.056, 1.503, 3.123, .144, 3.006, .144);
      s.box([side * 3.056 - .058, 2.894, -1.785], [side * 3.056 + .058, 3.033, 3.277], WOOD);
      s.tube([[side * 3.056, 2.33, 3.106], [side * 3.056, 2.943, 2.424]], .049, JADE, 7);
      // Two bolts and a crossed brace at the foot of each outboard post.
      s.box([side * 3.056 - .126, .021, 3.017], [side * 3.056 + .126, .353, 3.241], FLAME);
      for (const y of [.12, .27]) s.tube([[side * 3.056, y, 3.241], [side * 3.056, y, 3.266]], .026, BRASS, 6, true);
    }
    s.box([-3.267, 2.828, 3.037], [3.278, 3.01, 3.224], WOOD);
    for (let i = 0; i < 7; i++) {
      const x = i - 3.02;
      s.box([x, 2.982, -1.584], [x + .076, 3.091, 3.259], JADE);
    }
    for (let j = 0; j < 6; j++) {
      const z = -.84 + j * .74;
      wire(s, [-3.09, 3.093, z], [3.09, 3.093, z], .144, .024, IRON, 12);
      // Every stem grows from a taut wire. Leaves are two-sided, with a folded midrib.
      const count = phone ? 7 : 14;
      for (let k = 0; k < count; k++) {
        const t = (k + .4 + hash2(k, j) * .27) / count;
        const x = -3.09 + t * 6.18, y = 3.093 - .144 * Math.sin(t * Math.PI);
        const a = .16 + hash2(j + 311, k) * .251, d = a * (k % 2 ? -1 : 1);
        const tint = dye(GREEN, .68 + hash2(j, k + 98) * .68);
        const root: V3 = [x, y, z], tip: V3 = [x + d, y - a, z + .171];
        const left: V3 = [x - .125, y - a * .54, z + .171], right: V3 = [x + d, y - a * .452, z - .157];
        s.quad(root, left, tip, right, tint);
        s.quad(right, tip, left, root, dye(tint, .81));
      }
    }
    s.box([-.585, 1.29, -3.475], [.61, 2.44, -3.35], IRON);
    for (let i = 0; i < 8; i++) s.box([-.53, 1.351 + i * .13, -3.346], [.554, 1.409 + i * .13, -3.235], SHEET);
    for (let i = 0; i < 5; i++) {
      const x = -2.852 + i * .365;
      s.box([x, 1.08 + hash2(i, 12) * .379, -3.318], [x + .317, 2.52, -3.028], i % 2 ? MILK : BLUE);
      s.box([x + .114, 2.484, -3.41], [x + .212, 2.723, -2.979], WOOD);
      const y = .871 + i * .037;
      can(s, [i * .413 + .868, .854, -3.023], .131, y - .762, JADE, 7, BRASS);
    }
    s.tube([[-.687, 2.708, -3.456], [-.687, 2.708, -2.439]], .037, JADE, 7);
    lamp(s, [-.687, 2.463, -2.439]);
    // A second skin on the back and insulated louvres beside the sleeping hours.
    s.box([-2.807, .241, -3.697], [2.841, 2.699, -3.639], SHEET);
    for (let i = 0; i < 4; i++) {
      const x = -2.6 + 1.34 * i;
      s.box([x, 1.35, -3.758], [x + 1.17, 2.382, -3.695], i === 2 ? WARM : BLUE);
      for (let k = 0; k < 5; k++) s.box([x, 1.445 + .192 * k, -3.841], [x + 1.17, 1.546 + .192 * k, -3.74], JADE);
    }
  });
}
