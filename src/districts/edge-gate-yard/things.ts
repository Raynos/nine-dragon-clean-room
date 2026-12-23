// What lies about for The Tenth Family (src/one/stories/edge-gate-yard): Madam Yim's book, the lamp, the cake and the postcard, a small hand in a slot, bundles and suitcases.
import type { Paint, Shape } from '../../look/parts/shape';
import { dyed, plain, STEEL, turned, WOOD, type RGB } from '../../look/things/make';

const PAGE = plain([.46, .41, .31], { grime: .25 }), INK: Paint = plain([.02, .022, .04]), COVER = dyed([.1, .025, .02], { grime: .5 }), PI = Math.PI;
/** The book: whoever reads it is at +z, its spine along z at the origin. `W`, `H`: half of it is so wide, so deep is it; lines from ROW on, so far apart */
export const BOOK = { w: .2, d: .29, row: -.112, by: .0235, lines: 10 } as const;
const dice = (n: number) => (): number => { n = (n * 16807) % 2147483647; return n / 2147483647; };
/** ten names, none of them to be read; `under`: that one has a line under it; `up`: which way the page lies. `most`: so many of them are written */
function names(s: Shape, x0: number, seed: number, under: number, up: 1 | -1, most: number = BOOK.lines): void {
  const r = dice(seed + 11); for (let i = 0; i < 4; i++) r();
  for (let i = 0; i < most; i++) { const z = BOOK.row + i * BOOK.by, n = 2 + Math.floor(r() * 3), y0 = up > 0 ? .0006 : -.0016; let x = x0 + .018;
    for (let k = 0; k < n; k++) { const w = .011 + r() * .004; for (let q = 0; q < 3; q++) { const u = x + r() * w * .5, v = z - .007 + r() * .011; s.box([u, y0, v], [u + w * (.3 + r() * .4), y0 + .001, v + .0014], INK); } s.box([x + w * (.3 + r() * .3), y0, z - .0085], [x + w * (.3 + r() * .3) + .0014, y0 + .001, z + .0055], INK); x += w + .005; }
    if (i === under) s.box([x0 + .014, y0, z + .0085], [x0 + BOOK.w - .02, y0 + .001, z + .0103], INK); }
}
/** its covers and the thickness of what is not open */ export const covers = (s: Shape): void => { s.box([-BOOK.w - .008, 0, -BOOK.d / 2 - .008], [BOOK.w + .008, .006, BOOK.d / 2 + .008], COVER, { bevel: .003 }); for (const e of [-1, 1]) s.box([e < 0 ? -BOOK.w : .002, .006, -BOOK.d / 2], [e < 0 ? -.002 : BOOK.w, .0175, BOOK.d / 2], PAGE, { bevel: .002 }); };
/** one page lying open on it, to the right or to the left of the spine */ export const page = (side: 1 | -1, seed: number, under: number, most?: number) => (s: Shape): void => { const x0 = side > 0 ? .002 : -BOOK.w; s.box([x0, -.0004, -BOOK.d / 2], [x0 + BOOK.w - .002, .0004, BOOK.d / 2], PAGE); names(s, x0, seed, under, 1, most); };
/** a leaf that is just being turned: names above, and under it those of the next page, which lie upright once it is over */
export const leaf = (seed: number, under: number, next: number, there: number) => (s: Shape): void => { s.box([.002, -.0005, -BOOK.d / 2], [BOOK.w, .0005, BOOK.d / 2], PAGE); names(s, .002, seed, under, 1); names(s, .002, next, there, -1); };
/** the line he holds the lamp for; and the one that is ruled under it. Both begin at the origin and run along +x: whoever writes stretches them */
export const written = (s: Shape): void => { const r = dice(77); for (let k = 0; k < 9; k++) { const x = k * .0165; for (let q = 0; q < 4; q++) { const u = x + r() * .006, v = -.007 + r() * .012; s.box([u, 0, v], [u + .004 + r() * .005, .001, v + .0014], INK); } } }, ruled = (s: Shape): void => { s.box([0, 0, -.0009], [.165, .001, .0009], INK); };
export const ruler = (s: Shape): void => { s.box([-.1, 0, -.013], [.1, .003, .013], WOOD, { bevel: .001 }); for (let i = 0; i < 20; i++) s.box([-.097 + i * .01, .003, -.013], [-.0962 + i * .01, .0034, i % 5 ? -.008 : -.003], INK); };
export const pen = (s: Shape): void => { s.tube([[0, .005, 0], [.13, .012, .02]], .004, plain([.02, .02, .022], { wet: .8 }), 7, true); s.tube([[-.018, .003, -.003], [0, .005, 0]], .002, STEEL, 5, true); };

const IRON = dyed([.1, .095, .09], { grime: .6 }), GLOW: Paint = { scan: 'plain', tint: [1, .72, .36], glow: 1 };
/** a lamp to be held by its bow: the bow is at the origin */
export const lantern = (s: Shape): void => { s.tube([[0, -.36, 0], [0, -.31, 0]], .062, IRON, 14, true); s.tube([[0, -.31, 0], [0, -.18, 0]], .045, GLOW, 12); s.tube([[0, -.18, 0], [0, -.12, 0]], .054, IRON, 14, true); s.tube([[-.05, -.14, 0], [-.045, -.02, 0], [0, 0, 0], [.045, -.02, 0], [.05, -.14, 0]], .005, STEEL, 6); for (const a of [0, 1, 2, 3]) s.tube([[Math.cos(a * PI / 2 + .4) * .055, -.32, Math.sin(a * PI / 2 + .4) * .055], [Math.cos(a * PI / 2 + .4) * .055, -.17, Math.sin(a * PI / 2 + .4) * .055]], .003, STEEL, 4); };
/** a cake on a plate, one slice out of it, a knife beside it */
export function cake(s: Shape): void {
  turned(s, [0, 0, 0], [[.06, 0], [.15, .012], [.152, .016], [.06, .008], [0, .008]], plain([.5, .52, .5], { wet: .9 }), 22); const n = 28, gone = 4, r = .115, y0 = .012, y1 = .082, side = plain([.5, .34, .15], { grime: .15 }), top = plain([.62, .56, .42], { wet: .3 }), cream = plain([.6, .57, .48]), at = (k: number, y: number, q = r): [number, number, number] => [Math.cos(k / n * 2 * PI) * q, y, Math.sin(k / n * 2 * PI) * q];
  for (let k = 0; k < n - gone; k++) { s.quad(at(k + 1, y0), at(k, y0), at(k, y1), at(k + 1, y1), side); s.quad(at(k + 1, y1), at(k, y1), [0, y1, 0], [0, y1, 0], top); if (k % 3 === 1) turned(s, at(k + .5, y1, r * .8), [[.011, 0], [.009, .008], [0, .013]], k % 2 ? cream : plain([.4, .03, .03], { wet: .8 }), 8); }
  for (const [k, e] of [[0, 1], [n - gone, -1]] as const) { const c = [0, y0, 0] as const, d = [0, y1, 0] as const, a = at(k, y0), b = at(k, y1); if (e > 0) s.quad([...c], a, b, [...d], side); else s.quad(a, [...c], [...d], b, side); for (const h of [.034, .058]) { const u = at(k, h), v = at(k, h + .006); if (e > 0) s.quad([0, h, .001], [u[0], u[1], u[2] + .001], [v[0], v[1], v[2] + .001], [0, h + .006, .001], cream); else s.quad(u, [0, h, 0], [0, h + .006, 0], v, cream); } }
  s.box([.17, .002, -.1], [.19, .004, .06], STEEL); s.box([.168, .001, .06], [.192, .013, .15], WOOD, { bevel: .004 });
}
/** a postcard that leans: a road goes round a hill. Its foot is at the origin, its picture looks to +z */
export function postcard(s: Shape): void {
  const c = plain([.55, .52, .44]), flat = (x0: number, y0: number, x1: number, y1: number, z: number, tint: RGB): void => s.box([x0, y0, z], [x1, y1, z + .0006], plain(tint)); s.box([-.078, 0, -.0008], [.078, .108, .0008], c); flat(-.072, .05, .072, .102, .001, [.3, .42, .5]); flat(-.072, .006, .072, .05, .001, [.16, .24, .09]);
  for (let i = 0; i < 16; i++) { const u = -.06 + i * .0075, h = Math.sin(i / 15 * PI) * .03; s.box([u, .048, .0017], [u + .0077, .05 + h, .0022], plain([.11, .19, .08])); }
  for (let i = 0; i < 18; i++) { const k = i / 17, x = .03 * Math.sin(k * 3.6) - .02, w = .02 * (1 - k) + .003; s.box([x - w, .007 + k * .045, .0024], [x + w, .0102 + k * .045, .0029], plain([.4, .36, .28])); }
}
/** A child's hand out of a slot: the slot is the origin, it comes out to +z, and its fingers are up */
export function hand(s: Shape): void {
  const skin = plain([.5, .33, .22], { wet: .15 }), sleeve = dyed([.42, .3, .1], { grime: .3 }); s.tube([[0, -.01, -.14], [0, -.005, .03], [0, .01, .08]], .034, sleeve, 10, true); s.tube([[0, .008, .06], [0, .03, .115], [0, .06, .125]], .021, skin, 9, true); s.box([-.032, .055, .112], [.032, .118, .136], skin, { bevel: .011 });
  for (let i = 0; i < 4; i++) { const x = -.0245 + i * .0163, h = [.05, .06, .057, .044][i]!; s.tube([[x, .11, .124], [x * 1.25, .11 + h * .6, .126], [x * 1.35, .11 + h, .122]], .0076, skin, 7, true); } s.tube([[.028, .07, .124], [.05, .09, .128], [.058, .112, .126]], .0085, skin, 7, true);
}
/** a bundle tied in a cloth */
export const bundle = (i: number) => (s: Shape): void => { const c = dyed([[.3, .06, .05], [.08, .13, .2], [.3, .22, .08], [.1, .17, .12], [.22, .2, .17]][i % 5] as unknown as RGB, { grime: .4 }); turned(s, [0, 0, 0], [[.12, 0], [.19, .06], [.2, .14], [.13, .23], [.045, .27], [.05, .29], [0, .3]], c, 12); for (const a of [.5, 2.6]) s.tube([[0, .27, 0], [Math.cos(a) * .08, .33, Math.sin(a) * .08], [Math.cos(a) * .15, .29, Math.sin(a) * .15]], .017, c, 6, true); };
/** and what they have when they come back: a suitcase with nickel corners */
export const suitcase = (i: number) => (s: Shape): void => { const c = dyed([[.2, .07, .03], [.04, .09, .1], [.16, .12, .05]][i % 3] as unknown as RGB, { grime: .1, wet: .4 }); s.box([-.28, .02, -.09], [.28, .42, .09], c, { bevel: .025 }); for (const x of [-.27, .27]) for (const y of [.03, .41]) for (const z of [-.082, .082]) s.box([x - .03, y - .025, z - .013], [x + .03, y + .025, z + .013], STEEL, { bevel: .006 }); s.tube([[-.07, .42, 0], [-.06, .47, 0], [.06, .47, 0], [.07, .42, 0]], .011, WOOD, 7); };
