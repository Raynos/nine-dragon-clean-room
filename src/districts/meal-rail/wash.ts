// Three small signs of the night shift: clean cuffs, a patched basin, and new growth on the rack.
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { ball, BRASS, can, cloth, dye, hung, plain, turned, wire } from '../../look/things/make';
import { BLUE, FLAME, INK, IRON, JADE, MILK, PLANK, SHEET, SILK, WOOD } from './kit';

const LEAF = plain([.158, .321, .102], { wet: .66 });
const CLAY = plain([.42, .135, .072], { wet: .34 });
const ENAMEL = plain([.72, .81, .723], { wet: .7 });
const WATER = plain([.086, .228, .223], { wet: 1 });
const TOWEL = plain([.496, .427, .319]);

function leaf(s: Shape, at: V3, turn: number, length: number, dyeing: Paint): void {
  s.at(at, turn, () => {
    const mid: V3 = [0, -.18 * length, .48 * length], end: V3 = [.05 * length, -.58 * length, .79 * length];
    for (const side of [-1, 1]) {
      const a: V3 = [0, 0, 0], b: V3 = [side * length * .284, -.082 * length, .307 * length];
      // Folded along the vein. The paler underside is the side seen from below.
      s.quad(a, b, end, mid, dye(dyeing, side === 1 ? .89 : 1.1));
      s.quad(mid, end, b, a, dye(dyeing, side === 1 ? 1.1 : .89));
    }
  });
}

export function trellis(s: Shape, phone: boolean): void {
  for (let j = 0; j < 6; j++) {
    const z = -.84 + j * .74;
    wire(s, [-3.09, 3.093, z], [3.09, 3.093, z], .144, .017, IRON, 12);
    const branch: V3[] = [];
    const n = phone ? 10 : 17;
    for (let k = 0; k <= n; k++) {
      const t = k / n, swing = k * 1.86 + j;
      const p: V3 = [-3.09 + t * 6.18, 3.09 - .144 * Math.sin(t * Math.PI) + .041 * Math.cos(swing), z + .043 * Math.sin(swing)];
      branch.push(p);
      if (!k || k === n || (j * 3 + k) % 7 === 0) continue;
      const tip: V3 = [p[0] + .062 * Math.cos(swing), p[1] - .049 - .077 * hash2(k, j), p[2] + .072 * Math.sin(swing)];
      s.tube([p, tip], .009, LEAF, 4);
      const colour = dye(LEAF, .62 + .6 * hash2(k, j + 112));
      leaf(s, tip, swing * 73, .147 + .154 * hash2(j, k), colour);
      leaf(s, tip, swing * 73 + 162, .107 + .145 * hash2(j + 3, k), colour);
      if (j > 1 && (k + 3 * j) % 11 === 0) {
        const end: V3 = [tip[0], tip[1] - .138, tip[2]];
        s.tube([tip, end], .012, LEAF, 4);
        ball(s, end, .049, CLAY, 6, 1.13);
      }
    }
    s.tube(branch, .015, dye(LEAF, .68), 5);
  }
  // Thread the vines through the cross rails to a pair of troughs at their roots.
  for (const side of [-1, 1]) {
    const x = 3.056 * side;
    s.box([x - .113, .353, 2.987], [x + .117, .619, 3.24], CLAY, { top: INK });
    s.box([x - .134, .563, 2.971], [x + .135, .605, 3.261], CLAY);
    const stem: V3[] = [];
    for (let i = 0; i <= 16; i++) {
      const a = i * 1.294;
      const q: V3 = [x + .109 * Math.cos(a), .614 + i * .152, 3.115 + .119 * Math.sin(a)];
      stem.push(q);
      if (i % 2) leaf(s, q, a * 47, .196, LEAF);
    }
    stem.push([x, 3.085, 2.86], [x, 3.085, -.84]);
    s.tube(stem, .021, dye(LEAF, .75), 5);
  }
}

/** Two cheap cotton towels over a thicker waistcoat. Fold each edge around the same rod. */
function washLine(s: Shape, phone: boolean): void {
  const y = 2.429, z = -3.148;
  s.tube([[-2.889, y, -3.469], [-2.889, y, z], [-1.035, y, z], [-1.035, y, -3.469]], .026, IRON, 7);
  for (let i = 0; i < 4; i++) {
    const left = -2.816 + i * .443, w = i === 2 ? .422 : .375;
    const drop = [.79, 1.12, 1.32, .87][i];
    const paint = [TOWEL, BLUE, FLAME, MILK][i];
    const drape = (u: number, v: number): V3 => [
      left + w * u + .019 * v * Math.sin(i * 4 + 2.1 * v),
      y + .024 - v * drop + .021 * v * Math.cos(u * 4.6 + i),
      z + .033 + .039 * Math.sin(12 * u + i + .45 * v) * (.4 + .6 * v) + .047 * v * v,
    ];
    const density = phone ? 6 : 11;
    cloth(s, drape, density, phone ? 3 : 5, paint, { wide: w, tall: drop });
    for (const v of [.891, .934]) {
      const hem = Array.from({ length: density + 1 }, (_, n) => drape(n / density, v));
      s.tube(hem, .008, i % 2 === 0 ? MILK : BLUE, 4);
    }
    for (const u of [.16, .85]) {
      const x = left + w * u;
      s.box([x - .014, y - .055, z - .04], [x + .014, y + .09, z + .064], WOOD);
      s.tube([[x, y + .025, z + .061], [x, y + .025, z + .073]], .016, BRASS, 6, true);
    }
  }
}

function basin(s: Shape, phone: boolean): void {
  // The old waste travels along the front to the tiled floor.
  const sides = phone ? 10 : 16;
  for (const x of [1.206, 2.32]) {
    const z = -3.067;
    turned(s, [x, .854, z], [[.165, 0], [.262, .137], [.294, .158], [.294, .176], [.272, .176], [.162, .033], [0, .033]], ENAMEL, sides,
      { paints: [ENAMEL, ENAMEL, BLUE, BLUE, ENAMEL, ENAMEL] });
    can(s, [x, .968, z], .227, .007, x < 2 ? WATER : dye(WATER, .63), sides);
    s.tube([[x, 1.373, -3.5], [x, 1.373, -3.343], [x, 1.373, -3.156], [x, 1.295, -3.156]], .026, BRASS, 7, true);
    s.tube([[x, 1.373, -3.359], [x, 1.453, -3.359]], .02, IRON, 6);
    s.tube([[x - .061, 1.453, -3.359], [x + .061, 1.453, -3.359]], .019, x > 2 ? SILK : BLUE, 6, true);
    s.tube([[x, .458, -2.785], [x, .458, -2.703], [x, .17, -2.703], [.912, .17, -2.703]], .032, JADE, 6);
  }
  for (const x of [1.159, 1.197]) s.tube([[x, .993, -2.81], [x, 1.036, -2.772], [x, 1.037, -2.827]], .007, BRASS, 4);
  s.tube([[.912, .17, -2.703], [.912, .01, -2.703]], .039, IRON, 6);
  s.box([1.605, .854, -3.184], [1.904, .887, -2.948], WOOD);
  s.box([1.648, .887, -3.152], [1.807, .936, -3.059], MILK, { bevel: .012 });
  hung(s, [2.537, 2.881], .874, .416, -2.711, BLUE, { seed: .84, folds: 3, flare: .022, stripes: TOWEL });
  s.box([2.526, .855, -2.939], [2.892, .877, -2.687], BLUE);
}

export function changing(s: Shape, phone: boolean): void {
  washLine(s, phone);
  basin(s, phone);
  const front = -2.733;
  s.box([-3.019, .515, -3.413], [-.982, .572, front], PLANK);
  for (let i = 0; i < 3; i++) {
    const x = -2.922 + i * .641;
    s.box([x, .069, front - .029], [x + .583, .477, front], WOOD);
    s.box([x + .043, .11, front], [x + .545, .427, front + .019], i === 1 ? JADE : PLANK);
    s.tube([[x + .221, .364, front], [x + .221, .364, front + .063], [x + .375, .364, front + .063], [x + .375, .364, front]], .016, BRASS, 5);
  }
  for (let i = 0; i < 3; i++) {
    const x = -2.921 + .016 * i, y = .572 + .067 * i;
    s.box([x, y, -3.232], [x + .501, y + .067, -2.873], [BLUE, TOWEL, MILK][i], { bevel: .016 });
  }
  for (const x of [-1.592, -1.392]) {
    s.box([x, .572, -3.275], [x + .142, .601, -2.962], INK, { bevel: .012 });
    s.tube([[x, .589, -3.092], [x + .039, .668, -3.126], [x + .116, .667, -3.126], [x + .144, .589, -3.093]], .026, SILK, 5);
  }
  for (const x of [-.553, .546]) for (const y of [1.35, 2.396]) s.tube([[x, y, -3.36], [x, y, -3.317]], .025, BRASS, 6, true);
  s.box([-.55, 1.248, -3.46], [.581, 1.295, -3.141], SHEET);
}
