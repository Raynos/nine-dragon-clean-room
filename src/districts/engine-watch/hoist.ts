import type { V3 } from '../../look/parts/shape';
import { BRASS, can, turned } from '../../look/things/make';
import type { Frame } from '../meal-rail/kit';
import { COPPER, OXIDE, PAPER, POST, RED, STEEL, TIN, ZINC, lamp } from './materials';
import { cableHeight, LINE, ROOF } from './site';

/** The number of bites in the drum. On the live gauge a brass hand points to one of the three. */
export const marks = [-.96, 0, .96] as const;
export const drum = (x: number): V3 => [x, ROOF + 1.28, LINE.z + .256];

function mast(f: Frame, x: number, side: 1 | -1): void {
  const { s } = f, z = LINE.z, y = ROOF, beam = LINE.y;
  f.block([x - .36, y, z - .369], [x + .36, y + .26, z + .276], ZINC);
  f.block([x - .255, y + .26, z - .323], [x + .255, y + 1.883, z + .194], TIN);
  for (const d of [-1, 1]) {
    const a = x + .215 * d;
    f.block([a - .046, y + 1.882, z - .261], [a + .046, beam + .25, z - .12], OXIDE);
    s.tube([[a, y + .18, z + .208], [a, y + 1.63, z + .208], [a, y + 2.56, z - .168]], .041, COPPER, 7);
    can(s, [a, y + .254, z + .2], .071, .062, BRASS, 6);
    for (const h of [.55, .93, 1.62]) {
      s.box([a - .049, y + h, z + .18], [a + .049, y + h + .068, z + .253], STEEL);
    }
  }
  s.box([x - .33, beam + .2, z - .288], [x + .33, beam + .289, z + .22], TIN);
  s.tube([[x, beam - .212, z - .33], [x, beam - .212, z + .216]], .054, BRASS, 8, true);
  s.tube([[x, beam - .212, z - .132], [x, beam - .212, z + .131]], .194, POST, 12, true);
  for (const a of [-.11, .11])
    s.tube([[x, beam - .212, z + a - .017], [x, beam - .212, z + a + .017]], .248, OXIDE, 14, true);
  // Drum recess, with one, two and three bright teeth. A steady hand can read it by touch.
  s.at(drum(x), 0, () => {
    s.tube([[0, 0, -.077], [0, 0, .005]], .317, BRASS, 16, true);
    s.tube([[0, 0, 0], [0, 0, .014]], .283, STEEL, 16, true);
    for (const [i, t] of marks.entries()) {
      for (let n = 0; n <= i; n++) {
        const a = t + (n - i / 2) * .197;
        s.tube([[.213 * Math.sin(a), .213 * Math.cos(a), .022],
          [.265 * Math.sin(a), .265 * Math.cos(a), .022]], .014, PAPER, 5, true);
      }
    }
  });
  // Foot levers at the player's reach. Their punch marks read in the same direction as the dial.
  for (let n = 0; n < 3; n++) {
    const at = x + (n - 1) * .66;
    s.box([at - .308, y + .014, z + .68], [at + .308, y + .04, z + 1.31], STEEL, { bevel: .009 });
    s.box([at - .269, y + .04, z + .72], [at + .269, y + .048, z + 1.27], BRASS);
    for (let k = 0; k <= n; k++) {
      const a = at + (k - n / 2) * .108;
      s.box([a - .024, y + .048, z + .84], [a + .024, y + .057, z + 1.13], STEEL);
    }
  }
  // Brass gong, weights and a hooked lamp on the outside of the post.
  const a = x - side * .59;
  s.tube([[x, y + 2.12, z - .167], [a, y + 2.12, z - .167], [a, y + 1.858, z - .167]], .039, STEEL, 7);
  turned(s, [a, y + 1.546, z - .167], [[.208, 0], [.208, .049], [.124, .163], [.112, .283], [0, .332]], BRASS, 10);
  s.tube([[a, y + 1.805, z - .167], [a, y + 1.457, z - .167]], .017, OXIDE, 5);
  can(s, [a, y + 1.4, z - .167], .041, .103, STEEL, 7);
  s.tube([[x, y + 2.939, z - .18], [x, y + 2.939, z + .451], [x, y + 2.71, z + .451]], .032, TIN, 6);
  lamp(s, [x, y + 2.51, z + .451]);
}

export function hoist(f: Frame): void {
  const { s } = f;
  mast(f, LINE.east, -1);
  mast(f, LINE.west, 1);
  for (const off of [0, -.428]) {
    const wire = Array.from({ length: 33 }, (_, i): V3 => {
      const x = LINE.west + (LINE.east - LINE.west) * i / 32;
      return [x, cableHeight(x) + off, LINE.z];
    });
    s.tube(wire, off ? .013 : .024, off ? COPPER : STEEL, 6);
  }
  // A fixed witness on the line beside the shop, and the little signal mast at the old aerial.
  const mastX = -213.8, mastZ = -128.3;
  f.block([mastX - .275, ROOF, mastZ - .275], [mastX + .275, ROOF + .276, mastZ + .275], ZINC);
  s.tube([[mastX, ROOF + .259, mastZ], [mastX, ROOF + 4.288, mastZ]], .039, STEEL, 6);
  for (let i = 0; i < 3; i++) {
    const high = ROOF + 3.48 + i * .347, d = .655 - i * .12;
    s.tube([[mastX, high, mastZ - d], [mastX, high, mastZ + d]], .019, i ? TIN : BRASS, 6);
  }
  s.tube([[mastX, ROOF + 3.155, mastZ], [LINE.west, ROOF + 2.752, LINE.z - .17]], .016, RED, 5);
}
