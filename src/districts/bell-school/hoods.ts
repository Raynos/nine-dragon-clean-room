import { BRASS, WOOD, cloth, painted, wire } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import { brass, chalk, ink, linen, paper, red, slate, tile } from './ink';
import { plan } from './site';

const wet = painted([.46, .259, .072], { wet: .61, grime: .32 });
const ochre = painted([.661, .372, .092], { wet: .41, grime: .29 });
const edge = 1.69;

// Five independent hoods, tied out to different widths. From farther
// down the ring the brass loops count the rooms before the doors appear.
function awning(f: Frame, index: number): void {
  const { s } = f, reach = [1.12, 1.441, .85, 1.31, 1.15][index]!;
  for (const x of [-edge, edge]) {
    s.tube([[x, 2.48, .007], [x, 2.721, reach], [x, 3.033, .012]], .023, ink, 5);
    if (!f.phone) s.box([x - .053, 2.445, 0], [x + .053, 2.54, .054], BRASS);
  }
  cloth(s, (u, v) => [(2 * u - 1) * edge, 2.735 + .312 * v - .053 * Math.sin(u * Math.PI * 4) ** 2 * Math.sin(v * Math.PI),
    .013 + (reach - .013) * (1 - v)], f.phone ? 4 : 12, f.phone ? 2 : 4, ochre);
  cloth(s, (u, v) => [(2 * u - 1) * edge, 2.731 - (1 - v) * (.138 + .039 * Math.sin(u * Math.PI * 8) ** 2),
    reach + (1 - v) * .021], f.phone ? 8 : 24, 1, wet);
  s.tube([[-edge, 2.736, reach], [edge, 2.736, reach]], .026, brass, 5);
  for (let k = 0; k <= index; k++) {
    const x = (k - index / 2) * .137;
    s.box([x - .038, 2.604, reach + .031], [x + .038, 2.721, reach + .049], chalk);
  }
}

// Evidence of the morning class on the sheltered faces. Oils, drips
// and chalk tips point out which side to enter from the air balcony.
export function fronts(f: Frame, i: number): void {
  const { s } = f;
  if (i >= 5) awning(f, i - 5);
  const left = i % 2 ? 1 : -1;
  const stripe = i % 3 === 0 ? red : i % 3 === 1 ? brass : slate;
  for (const x of [-1.446, 1.446]) {
    s.box([x - .297, .026, .003], [x + .29, .776, .024], tile);
    s.box([x - .309, .771, .022], [x + .298, .824, .052], stripe);
    if (i === 6 && x > 0) continue;
    s.box([x - .319, .828, .004], [x + .303, 2.927, .018], ink);
    if (x * left < 0) {
      s.box([x - .158, 1.258, .018], [x + .152, 1.914, .047], paper);
      for (let j = 0; j < 3; j++) {
        const z = 1.34 + .189 * j;
        s.box([x - .078, z, .046], [x + .08, z + .048, .055], stripe);
      }
    }
  }
  s.at([0, 0, -plan.depth], 180, () => {
    const z = .088, x = left * 1.412;
    for (const side of [-1, 1]) {
      const u = side * 1.444;
      s.box([u - .256, .08, .014], [u + .253, 2.872, .034], ink);
      s.box([u - .194, .84, .03], [u + .191, 2.342, .05], stripe);
    }
    s.box([-1.79, 2.449, .034], [1.79, 2.937, .085], ink);
    for (let j = -5; j <= 5; j++) {
      const u = j * .28;
      s.box([u - .115, 2.501, z], [u + .115, 2.868, z + .037], (i + j) % 4 ? paper : linen);
    }
    s.box([x - .246, .732, .051], [x + .26, .809, .173], WOOD);
    if (i % 2 === 0) {
      wire(s, [-1.557, 2.937, .257], [1.56, 2.893, .252], .157, .011);
      for (const u of [-1.557, 1.56]) s.tube([[u, 2.901, .076], [u, 2.911, .286]], .028, brass, 5);
      for (const u of [-1.153, -.371, .21, .727, 1.147]) {
        const y = 2.88 - .157 * Math.sin((u + 1.557) * Math.PI / 3.117);
        cloth(s, (a, b) => [u + (a - .5) * .246, y - (1 - b) * .229, .258 + (1 - b) * (.047 + .037 * a)], 2, 1, stripe);
        if (!f.phone) s.box([u - .022, y - .052, .238], [u + .022, y + .088, .293], BRASS);
      }
    }
  });
}
