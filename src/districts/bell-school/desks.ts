// Each doorway remains a 2 m path between lanes. Thin desks under the
// shutters, writing boards and the lamp rack line its two sides.
import type { Frame } from '../../zone/rooms/street/build';
import { STEP } from '../../zone/rooms/street/plan';
import { BRASS, DARK, WOOD, can, turned } from '../../look/things/make';
import { brass, chalk, ink, linen, metal, paper, red, slate, teak, tile } from './ink';
import { window } from './site';

function shelf(f: Frame, x: number, z: number, wide: number, high: number, closed: boolean): void {
  const { s } = f, a = z - wide / 2, b = z + wide / 2;
  f.solid([x - .238, STEP, a], [x + .238, high, b]);
  s.box([x - .238, high - .076, a], [x + .238, high, b], teak);
  for (const k of [-1, 1]) {
    const at = z + k * (wide / 2 - .043);
    s.box([x - .188, STEP, at - .036], [x + .188, high - .077, at + .036], closed ? ink : WOOD);
  }
  if (closed) {
    s.box([x - .185, .143, a + .08], [x + .185, high - .076, b - .08], ink);
    s.box([x - .19, high - .274, a + .132], [x + .19, high - .123, b - .132], teak);
    s.box([x - .212, high - .211, z - .08], [x + .212, high - .172, z + .08], BRASS);
  } else s.box([x - .09, .219, a + .065], [x + .09, .287, b - .065], WOOD);
}

function lesson(f: Frame, i: number): void {
  const { s } = f;
  // Each room has a different job. The first flight faces the wet side.
  switch (i) {
    case 0: // drying the washed slates
      for (let j = 0; j < 9; j++) {
        const z = -.52 + j * .13;
        s.box([-.168, 0, z - .028], [.17, .23, z + .028], WOOD);
        s.box([-.157, .017, z - .032], [.157, .218, z + .032], slate);
      }
      break;
    case 1: // seal carving, worn blocks and vermilion paste
      for (let j = 0; j < 7; j++) {
        const z = -.495 + .123 * j;
        s.box([-.043, 0, z], [.068, j % 2 ? .19 : .13, z + .1], j % 3 ? chalk : red);
      }
      can(s, [0, 0, .52], .109, .054, brass, 8, red);
      break;
    case 2: // brushes tied by their hanging loops
      for (const z of [-.43, 0, .42]) {
        can(s, [0, 0, z], .107, .216, tile, 8, DARK);
        for (let k = -2; k <= 2; k++) {
          const x = k * .035, h = .46 + (k % 2) * .062;
          s.tube([[x, .2, z], [x * 1.53, h, z + x]], .011, WOOD, 4);
          s.tube([[x * 1.53, h - .038, z + x], [x * 1.59, h + .024, z + x]], .014, DARK, 4);
        }
      }
      break;
    case 3: // the two lifting wheels of a little wooden winch
      for (const z of [-.517, .517]) s.box([-.097, 0, z - .049], [.098, .47, z + .049], teak);
      s.tube([[0, .35, -.614], [0, .35, .61]], .037, BRASS, 6);
      for (const z of [-.25, .12]) {
        s.tube([[0, .35, z - .029], [0, .35, z + .029]], .216, ink, 12, true);
        s.tube([[0, .35, z], [0, .35, z + .09]], .064, BRASS, 7, true);
      }
      break;
    case 4: // paper rolled in tubes
      for (let j = 0; j < 7; j++) {
        const z = -.56 + .18 * j, h = .36 + (j % 3) * .122;
        can(s, [0, 0, z], .076, h, j % 3 ? paper : red, 7, DARK);
        can(s, [0, h * .6, z], .078, .024, ink, 7);
      }
      break;
    case 5: // shallow trays for counting beads
      for (const z of [-.36, .32]) {
        s.box([-.22, 0, z - .265], [.22, .037, z + .265], WOOD);
        for (let j = -2; j <= 2; j++) {
          const q = z + j * .091;
          s.tube([[-.19, .066, q], [.19, .066, q]], .013, BRASS, 4);
          for (let k = 0; k < 4; k++) {
            const x = k * .066 - (k <= Math.abs(j) ? .16 : .041);
            s.tube([[x, .066, q], [x + .047, .066, q]], .034, k > j ? red : ink, 6, true);
          }
        }
      }
      break;
    case 6: // seat of the bell keeper, five brass weights and a clean rag
      for (let j = 0; j < 5; j++) {
        const z = -.53 + .197 * j, h = .25 - .032 * j;
        turned(s, [0, 0, z], [[.09, 0], [.057, h * .67], [.035, h], [0, h]], BRASS, 6);
      }
      s.box([-.17, 0, .427], [.168, .061, .612], paper);
      break;
    case 7: // stitched copybooks
      for (let j = 0; j < 3; j++) for (let k = 0; k < 2 + j; k++) {
        const z = -.407 + j * .411, y = k * .043;
        s.box([-.13, y, z - .18], [.13, y + .04, z + .18], paper, { top: k % 2 ? ink : red });
        s.box([-.13, y, z - .179], [-.094, y + .043, z + .179], ink);
      }
      break;
    case 8: // hurricane lamps being re-glazed
      for (const z of [-.496, 0, .49]) {
        turned(s, [0, 0, z], [[.088, 0], [.118, .072], [.111, .246], [.065, .328], [.09, .366], [0, .366]],
          metal, 8, { paints: [metal, z ? linen : DARK, z ? linen : DARK, brass, DARK] });
        s.tube([[0, .24, z - .116], [0, .462, z - .074], [0, .462, z + .074], [0, .24, z + .116]], .009, ink, 4);
      }
      break;
    default: // three reels of signal flags
      for (const z of [-.42, 0, .42]) {
        can(s, [0, 0, z], .16, .037, teak, 8);
        can(s, [0, .037, z], .134, .36, z < 0 ? red : z ? paper : ink, 9);
        can(s, [0, .397, z], .16, .037, teak, 8, chalk);
      }
  }
}

export function desks(f: Frame, i: number): void {
  const { s } = f, hand = i % 2 ? 1 : -1;
  const x = hand * 1.361, z = (i % 3) * .72 - 3.54, h = i < 5 ? .826 : .91;
  shelf(f, x, z, 1.44, h, i % 3 === 0);
  s.at([x, h, z], 0, () => lesson(f, i));
  // On the opposite face are the notes for tomorrow's lesson.
  const edge = -hand * 1.602;
  s.at([edge, 1.24, -2.8], hand * 90, () => {
    s.box([-1.26, -.069, -.022], [1.26, .944, .023], WOOD);
    s.box([-1.19, 0, .022], [1.19, .877, .035], slate);
    s.box([-1.23, -.061, .017], [1.23, -.003, .147], teak);
    for (let row = 0; row < 3; row++) {
      let a = -1.042;
      for (let k = 0; k < 3; k++) {
        const rise = .692 - .22 * row, b = a + .194 + ((row * 3 + k * 2 + i) % 5) * .094;
        s.box([a, rise, .035], [b, rise + .016, .041], row ? chalk : paper);
        a = b + .114;
      }
    }
    if (!f.phone) for (const p of [-.977, -.531, -.387]) s.box([p, 0, .049], [p + .109, .022, .084], chalk);
  });
  if (i !== 6) return;
  const l = window.x - window.half, r = window.x + window.half;
  f.block([l - .066, window.low - .068, -.355], [r + .066, window.low, .235], brass);
  for (const side of [-1, 1]) {
    const a = window.x + side * (window.half + .033);
    s.box([a - .033, window.low, -.321], [a + .033, window.high, .075], ink);
  }
  s.box([l - .079, window.high, -.306], [r + .079, window.high + .085, .127], red);
}
