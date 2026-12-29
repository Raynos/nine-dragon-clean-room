import { BRASS, can, dye, p, plain, turned, wire } from '../../look/things/make';
import type { Shape, V3 } from '../../look/parts/shape';
import { BLUE, BRICK, FLAME, Frame, INK, IRON, JADE, MILK, PLANK, SHEET, SILK, WOOD } from './kit';
import { china, lamp } from './kitchen';
import { HIGH, LOW } from './site';

const TILE = p('roof-tiles', [.59, .86, .81], { wet: .78 });
const PAPER = plain([1, .75, .37], { glow: .158 });

/** Cast wheel with a slot in the rim and a pin drawn beyond its hub. In the local x/y plane. */
export function bearing(s: Shape, at: V3, r: number, teeth = 8): void {
  s.at(at, 0, () => {
    const points: V3[] = [];
    for (let i = 0; i <= teeth * 2; i++) {
      const a = Math.PI * i / teeth;
      points.push([Math.sin(a) * r, Math.cos(a) * r, 0]);
    }
    for (const z of [-.07, .07]) s.tube(points.map(([x, y]) => [x, y, z] as V3), r * .082, z > 0 ? IRON : FLAME, 6);
    for (let i = 0; i < teeth; i++) {
      const a = 2 * Math.PI * i / teeth, x = Math.sin(a) * r, y = Math.cos(a) * r;
      // A fork at each tip catches both faces of the casting.
      s.tube([[0, 0, 0], [x * .78, y * .78, 0]], r * .064, JADE, 6);
      for (const sign of [-1, 1]) s.tube([[x * .73, y * .73, 0], [x, y, sign * .07]], r * .046, JADE, 5);
      s.tube([[x, y, -.099], [x, y, .099]], .034, i ? IRON : BRASS, 6, true);
      for (const z of [-.103, .103]) s.tube([[x, y, z], [x, y, z * 1.13]], .025, BRASS, 6, true);
    }
    s.tube([[0, 0, -.193], [0, 0, .137]], r * .235, BRASS, 10, true);
    s.tube([[0, 0, .137], [0, 0, .186]], r * .129, IRON, 6, true);
  });
}

function eave(f: Frame): void {
  const { s, phone } = f;
  const ridge = HIGH + 5.37, middle = -.67;
  // Several overlapping ledges keep the tile and the hero's feet together at the ridge.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = middle + side * (i + .5) * .825, y = ridge - (i + 1) * .243;
      const toe = z + side * .4125;
      f.block([77.13, y - .156, z - .423], [85.65, y, z + .423], WOOD, true, true, TILE);
      s.box([77.06, y - .065, toe - .048], [85.72, y + .017, toe + .048], JADE);
      if (i < 4) continue;
      const size = phone ? .627 : .382;
      for (let x = 77.23; x < 85.6; x += size) {
        const sway = Math.max(0, Math.abs(x - 81.39) - 2.6) ** 2 * .1;
        s.tube([[x, y - .023, toe - side * .61], [x, y + sway, toe + side * .066]], .089, IRON, 7, true);
        s.tube([[x, y + sway, toe + side * .05], [x, y + sway, toe + side * .09]], .043, BRASS, 7, true);
      }
    }
  }
  s.tube([[77, ridge - .18, middle], [85.8, ridge - .18, middle]], .18, JADE, 9, true);
  for (const a of [77.22, 85.56]) {
    s.box([a - .13, HIGH + 3.83, -4.46], [a + .13, HIGH + 4.02, 3], FLAME, { top: WOOD });
    for (const d of [-1, 1]) s.tube([[a, HIGH + 3.94, middle + 3.68 * d], [a, ridge - .35, middle]], .107, JADE, 7, true);
  }
  for (const x of [77.8, 84.95]) for (const z of [-4, 2.64]) {
    f.body([x, HIGH + 1.964, z], [.276, 3.928, .276]);
    turned(s, [x, HIGH, z], [[.266, 0], [.266, .157], [.18, .238], [.136, .32], [.136, 3.28], [.19, 3.36], [.19, 3.85]], FLAME, 9,
      { paints: [IRON, IRON, BRASS, FLAME, BRASS, WOOD] });
    for (const y of [1.05, 3.08, 3.12]) can(s, [x, HIGH + y, z], .151, .025, BRASS, 9);
    for (const d of [-1, 1]) s.box([x - .18, HIGH + 3.46, z - .23 + d * .24], [x + .18, HIGH + 3.68, z + .23 + d * .24], JADE);
  }
  for (const z of [-4, 2.64]) {
    s.box([77.06, HIGH + 3.68, z - .107], [85.72, HIGH + 3.95, z + .107], FLAME);
    for (let i = 0; i < 13; i++) {
      const x = 77.4 + .651 * i;
      s.box([x - .175, HIGH + 3.726, z - .113], [x + .175, HIGH + 3.889, z + .113], i % 4 === 0 ? PAPER : WOOD);
    }
  }
  s.box([81.22, HIGH + 3.86, -4.53], [81.48, HIGH + 4.01, 3.3], IRON);
  s.tube([[81.35, HIGH + 3.93, -.76], [81.35, HIGH + 3.13, -.76]], .022, BRASS, 6);
  lamp(s, [81.35, HIGH + 2.89, -.76], true);
  s.tube([[81.35, HIGH + 2.74, -.76], [81.35, HIGH + 2.56, -.76]], .026, FLAME, 6, true);
}

/** Lead-in rim, working treadle and grooves for two different returns. */
export function pavilion(f: Frame): void {
  eave(f);
  const { s, phone } = f;
  f.block([78.06, HIGH, 1.92], [83.72, HIGH + .822, 2.84], JADE, false, true, WOOD);
  s.at([78, HIGH, 1.91], 0, () => {
    s.box([.032, .82, -.123], [5.777, .893, .98], PLANK, { top: SHEET });
    for (let j = 0; j < 6; j++) {
      const x = .12 + j * .93;
      s.box([x, .08, -.036], [x + .874, .754, -.008], j === 1 ? IRON : WOOD);
      s.box([x + .054, .189, -.065], [x + .809, .675, -.036], j % 2 ? BLUE : JADE);
      s.tube([[x + .294, .483, -.062], [x + .294, .483, -.105], [x + .583, .483, -.105], [x + .583, .483, -.062]], .021, BRASS, 6);
    }
    // The weight is behind the pivot. The brake flags have two different shapes when unlit.
    s.box([.57, .035, -.904], [1.37, .113, .024], IRON, { top: PLANK });
    for (let i = 0; i < 6; i++) s.box([.64, .113, -.842 + i * .129], [1.3, .128, -.816 + i * .129], BRASS);
    s.tube([[1.27, .078, -.218], [1.51, 1.03, .16], [1.51, 2.77, .48]], .039, IRON, 6);
    s.box([1.44, 1.37, .13], [1.59, 2.81, .83], FLAME);
    for (let i = 0; i < 4; i++) s.box([1.396, 1.63 + i * .279, .098], [1.634, 1.72 + i * .279, .183], MILK);
    for (const x of [3.12, 4.98]) {
      s.box([x - .065, .892, .437], [x + .065, 3.78, .596], IRON);
      s.tube([[x, 1.741, .46], [x, 2.316, .079], [x, 2.62, .079], [x, 2.692, .49]], .047, JADE, 6);
      s.tube([[x, 2.323, .018], [x, 2.323, .168]], .071, BRASS, 7, true);
    }
    s.box([2.96, 1.735, .28], [5.146, 1.98, .528], JADE);
    // Ratchet and the short hanging chain to release the pawl.
    s.tube([[3.12, 2.323, .079], [3.52, 2.323, .079], [3.663, 2.172, .166]], .044, IRON, 6);
    s.box([3.585, 2.108, .06], [3.705, 2.228, .295], WOOD);
    for (let j = 0; j < 11; j++) {
      const y = 2.326 - j * .092;
      s.at([3.12, y, .024], j % 2 ? 90 : 0, () =>
        s.tube([[-.026, .027, 0], [0, .061, 0], [.026, .027, 0], [.026, -.027, 0], [0, -.061, 0], [-.026, -.027, 0], [-.026, .027, 0]], .009, j % 3 ? IRON : BRASS, 4));
    }
    s.tube([[3.12, 1.358, .024], [3.12, 1.13, .024]], .035, FLAME, 7, true);
    s.at([4.04, 1.741, .178], 180, () => bearing(s, [0, 0, 0], .578));
    s.tube([[4.04, 1.741, .044], [3.714, 1.421, .01], [3.714, 1.421, -.251]], .04, BRASS, 7, true);
    for (const x of [.49, 2.68, 5.42]) china(s, [x, .893, .216], x === 2.68, phone ? 7 : 11);
    for (let i = 0; i < 4; i++) {
      const x = 1.88 + (i % 2) * .324;
      s.box([x, .894 + .068 * Math.floor(i / 2), .52], [x + .302, .957 + .068 * Math.floor(i / 2), .85], i % 3 === 1 ? SILK : MILK);
    }
  });
  for (const x of [79, 83.61]) {
    s.tube([[x, HIGH + 3.8, 2.6], [x, HIGH + 2.72, 2.6]], .012, INK, 5);
    lamp(s, [x, HIGH + 2.48, 2.6]);
  }
  // The metal drain follows the outer girder down to a smaller, still usable bearing.
  for (const x of [84.58, 85.56]) {
    s.tube([[x, HIGH + .65, 2.64], [x, HIGH + .65, 3.39], [x, LOW + .82, 3.39], [x, LOW + .82, 3.8]], .055, JADE, 7);
    for (const y of [207.4, 209.5, 210.87]) s.box([x - .095, y, 3.243], [x + .095, y + .076, 3.467], BRASS);
  }
  s.box([84.16, LOW + .43, 3.37], [85.88, LOW + 2.2, 3.551], FLAME);
  bearing(s, [85, LOW + 1.565, 3.746], .532);
  s.box([84.71, LOW + .77, 3.607], [85.29, LOW + .872, 4.01], JADE);
  can(s, [85, LOW + .872, 3.851], .108, .145, BRASS, 9, INK);
  s.box([82.54, LOW + 1.21, 3.341], [83.427, LOW + 1.99, 3.484], BRICK);
  for (let i = 0; i < 5; i++) s.box([82.68 + .118 * i, LOW + 1.29, 3.484], [82.751 + .118 * i, LOW + 1.59 + .058 * i, 3.495], MILK);
  wire(s, [82.3, HIGH - .216, 3.38], [89.41, HIGH - .216, 3.38], .415, .023);
  for (const x of [83.75, 88.57]) {
    s.tube([[x, LOW + 4.35, 3.387], [x, LOW + 2.848, 3.795]], .033, IRON, 6);
    lamp(s, [x, LOW + 2.614, 3.795], false, x > 88);
  }
}
