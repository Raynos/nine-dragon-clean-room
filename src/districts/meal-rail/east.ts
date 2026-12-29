// At the Red Door end, six bunks ride the old girder. Beyond them is an open changing bay
// inside the trellis. Its back wall, two entrances and clothing are visible from the lower roofs.
import { hash2 } from '../../core/rng';
import { BRASS, dye, hung, p, plain } from '../../look/things/make';
import type { Shape } from '../../look/parts/shape';
import { BLUE, BRICK, FLAME, Frame, INK, IRON, JADE, MILK, PLANK, PLASTER, SHEET, SILK, WOOD } from './kit';
import { china, lamp } from './kitchen';
import { changing, trellis } from './wash';
import { BED, bend, HIGH } from './site';

const WALL = p('concrete-boards', [.83, .77, .67], { grime: .6 });
const WARM = plain([.74, .47, .217], { glow: .131 });
const MATTRESS = p('plaster-pink', [.94, .95, .83], { grime: .3 });

// Seen end-on from the pavilion: each brass moon is the key to a bunk. Three by two,
// just like the rooms. A paper notched twice is the night shift.
function keys(s: Shape): void {
  s.at([87.63, HIGH, -3.599], -90, () => {
    for (let j = 0; j < 7; j++) {
      const y = .036 + j * .102;
      s.box([-.89, y, -.013], [.821, y + .091, .031], j % 3 === 0 ? WOOD : PLANK);
    }
    const paper = plain([.914, .635, .255], { glow: .098 });
    s.box([-.692, .97, 0], [.706, 2.578, .054], WOOD);
    s.box([-.601, 1.065, .054], [.608, 2.487, .073], BLUE);
    for (const x of [-.628, .638]) s.box([x - .027, 1.01, .057], [x + .027, 2.534, .087], BRASS);
    for (let n = 0; n < 6; n++) {
      const x = -.388 + (n % 3) * .388, y = 1.584 + (n < 3 ? 0 : .566);
      s.box([x - .141, y - .343, .074], [x + .137, y + .155, .081], n === 2 ? SILK : PLANK);
      s.box([x - .092, y - .285, .082], [x + .098, y + .106, .096], n < 3 ? paper : MILK);
      for (let i = 0; i < 1 + Math.floor(n / 3); i++) s.box([x - .091, y + .008 + .043 * i, .097], [x + .013, y + .031 + .043 * i, .103], INK);
      s.tube([[x, y + .143, .087], [x, y + .143, .129]], .022, BRASS, 5, true);
      if (n === 2) continue;
      s.tube([[x, y + .142, .123], [x, y - .119, .123]], .009, FLAME, 4);
      s.tube([[x, y - .16, .102], [x, y - .16, .129]], .073, BRASS, 10, true);
      s.tube([[x + .026, y - .144, .129], [x + .026, y - .144, .135]], .055, IRON, 8, true);
    }
    s.tube([[-.682, 2.744, .069], [.691, 2.744, .069]], .044, paper, 7, true);
    s.box([-.747, 2.783, -.006], [.751, 2.842, .139], JADE);
    s.tube([[-.746, 2.719, -.057], [-.746, 2.719, .066], [-.636, 2.743, .066]], .04, IRON, 6);
    s.tube([[.676, 2.743, .066], [.743, 2.743, .066], [.743, 3.229, .066]], .037, IRON, 6);
    s.lamp({ at: [0, 2.657, .118], colour: [1, .654, .38], kind: 'lamp', power: 9, reach: 3.4 });
  });
}

function beds(f: Frame): void {
  keys(f.s);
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
        const left = (i + j) % 2 === 0, gap = left ? .92 : .474;
        const from = x + (left ? gap : 0), to = x + (left ? 1.973 : 1.973 - gap);
        const curtain = dye(i === 2 ? BLUE : i === j ? BRICK : JADE, .93 + .28 * hash2(i, j));
        s.tube([[x, y + .97, .244], [x + 1.973, y + .97, .244]], .018, BRASS, 6);
        hung(s, [from, to], y + .965, .903, .25, curtain, { seed: 3 * i + j, folds: 6, flare: .023, deep: .041, fine: f.phone ? .52 : .82 });
        for (let n = 0; n < 5; n++) {
          const a = from + (to - from) * (.04 + n * .23);
          s.box([a, y + .934, .214], [a + .048, y + 1.015, .276], WOOD);
        }
        s.box([x + .057, y, -1.18], [x + 1.91, y + .153, .225], MATTRESS);
        const open = x + ((i + j) % 2 ? 1.51 : .084);
        s.box([open, y + .153, -.75], [open + .381, y + .277, .203], MILK);
        s.box([x + .144, y + .89, .323], [x + .256, y + 1.063, .348], i === j ? SILK : MILK);
      }
      if (i < 2) {
        for (let j = 0; j < 6; j++) s.box([x, 2.672 + .084 * j, -.409], [x + 1.973, 2.72 + .084 * j, .217], IRON, { top: BRASS });
      } else {
        s.box([x, 2.599, -.97], [x + 1.973, 2.665, .286], PLANK);
        s.box([x, 2.64, -.962], [x + 1.973, 3.209, -.93], WARM);
        for (let a = 0; a < 3; a++) {
          s.box([x + .093, 2.665 + .077 * a, -.238], [x + .654, 2.742 + .077 * a, .086], a === 1 ? BLUE : MILK, { bevel: .013 });
        }
        for (const dx of [1.041, 1.49]) china(s, [x + dx, 2.665, -.031], false, 9);
      }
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
    trellis(s, phone);
    s.box([-.585, 1.29, -3.475], [.61, 2.44, -3.35], IRON);
    for (let i = 0; i < 8; i++) s.box([-.53, 1.351 + i * .13, -3.346], [.554, 1.409 + i * .13, -3.235], SHEET);
    changing(s, phone);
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
