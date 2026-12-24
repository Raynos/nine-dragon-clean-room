// What makes a gilded restaurant out of the Golden Carp's bare rooms: nothing here is solid, and all of it is out of the way. In the house's own metres (where.ts).
import type { Set4 } from '../../look/hall/build';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { DOWN, ROOF, TABLES, UP, X } from './where';

type S = Set4;
const GOLD: Paint = { ...P.brass, tint: [1, .72, .3] }, LACQUER: Paint = { ...P.red, tint: [1.2, .2, .16], wet: .6 }, DARK: Paint = { ...P.wood, tint: [.3, .2, .15] }, RUG: Paint = { scan: 'plain', tint: [.42, .05, .05] }, HEM: Paint = { scan: 'plain', tint: [.74, .5, .16] }, GLOW: Paint = { scan: 'plain', tint: [1, .2, .08], glow: 1.1 };
const PAPER: Paint = { scan: 'plain', tint: [.82, .74, .56] }, INK: Paint = { scan: 'plain', tint: [.05, .04, .04] }, JADE: Paint = { scan: 'plain', tint: [.1, .36, .26], wet: .8 }, CHINA: Paint = { scan: 'plain', tint: [.86, .88, .84], wet: .9 }, LEAF: Paint = { scan: 'plain', tint: [.07, .2, .08] }, KOI: Paint = { scan: 'plain', tint: [1, .36, .05], glow: .5 }, FOAM: Paint = { scan: 'plain', tint: [.5, .9, .82], glow: .3 };

/** a small red lantern on its string, gold at both ends: it glows and lights nothing */
function bulb(s: S, x: number, y: number, z: number, r = .17): void {
  s.shape.tube([[x, y - r, z], [x, y - r * .5, z], [x, y + r * .5, z], [x, y + r, z]], r, GLOW, 9, true);
  for (const k of [-1, 1]) s.shape.tube([[x, y + k * r, z], [x, y + k * r * 1.3, z]], r * .5, GOLD, 7, true);
  s.shape.tube([[x, y - r * 1.3, z], [x, y - r * 2.4, z]], .018, HEM, 4);
}
/** a cord of them that sags from a to b */
function cord(s: S, a: V3, b: V3, n: number, sag = .5): void {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t];
  s.shape.tube(Array.from({ length: 9 }, (_, i) => at(i / 8)), .014, DARK, 4);
  for (let i = 1; i <= n; i++) { const [x, y, z] = at(i / (n + 1)); bulb(s, x, y - .24, z, .15); }
}
type Put = (p: number, q: number, y0: number, y1: number, deep: number, paint: Paint) => void;
/** on a wall's face: `at` is the x or z of that face, `out` the way off it; from p to q along it and y0 to y1 up */
const face = (s: S, on: 'x' | 'z', at: number, out: 1 | -1): Put => (p, q, y0, y1, deep, paint) => {
  const lo = Math.min(at, at + out * deep), hi = Math.max(at, at + out * deep);
  if (on === 'x') s.shape.box([lo, y0, p], [hi, y1, q], paint); else s.shape.box([p, y0, lo], [q, y1, hi], paint);
};
/** a lacquered panel in a gilded frame, with a lattice of gold in its upper half */
function panel(put: Put, p: number, q: number, y0: number, y1: number): void {
  put(p, q, y0, y1, .03, GOLD); put(p + .07, q - .07, y0 + .07, y1 - .07, .045, LACQUER); const m = y0 + (y1 - y0) * .45; put(p + .07, q - .07, m - .03, m + .03, .06, GOLD);
  for (let u = p + .3; u < q - .2; u += .26) put(u - .014, u + .014, m, y1 - .07, .058, GOLD);
  for (let h = m + .26; h < y1 - .15; h += .26) put(p + .07, q - .07, h - .014, h + .014, .056, GOLD);
}
/** a scroll of paper with a few strokes on it */
function scroll(put: Put, at: number, y: number, seed: number): void {
  put(at - .26, at + .26, y - .75, y + .75, .02, PAPER); for (const k of [-.78, .78]) put(at - .32, at + .32, y + k - .035, y + k + .035, .05, DARK);
  for (let i = 0; i < 5; i++) { const w = .07 + ((seed * 7 + i * 5) % 9) * .012, u = ((seed + i * 3) % 5 - 2) * .02, h = y + .52 - i * .26; put(at + u - w, at + u + w, h - .02, h + .02, .026, INK); put(at + u - .018, at + u + .018, h - .09, h + .07, .026, INK); }
}
const rug = (s: S, x0: number, x1: number, y: number, z0: number, z1: number, paint: Paint = RUG): void => { s.shape.box([x0, y, z0], [x1, y + .012, z1], HEM); s.shape.box([x0 + .12, y + .004, z0 + .12], [x1 - .12, y + .018, z1 - .12], paint); };
/** a pot with a clipped pine in it */
function pine(s: S, x: number, y: number, z: number, k = 1): void {
  s.shape.tube([[x, y, z], [x, y + .45 * k, z]], .3 * k, JADE, 12, true); s.shape.tube([[x, y + .4 * k, z], [x + .1 * k, y + .9 * k, z], [x - .08 * k, y + 1.4 * k, z + .05]], .045 * k, DARK, 6);
  for (const [u, h, v, r] of [[.24, .95, 0, .3], [-.26, 1.2, .1, .34], [.02, 1.55, 0, .3]] as const) s.shape.tube([[x + u * k, y + (h - .06) * k, z + v * k], [x + u * k, y + (h + .08) * k, z + v * k]], r * k, LEAF, 9, true);
}
/** a koi close behind a pane, seen from the side: a body, a tail and a fin */
function koi(s: S, x: number, y: number, z: number, long: number, way: 1 | -1): void {
  s.shape.tube([[x, y, z + way * long * .5], [x, y + .01, z + way * long * .25], [x, y, z - way * long * .1], [x, y - .01, z - way * long * .34]], long * .13, KOI, 7, true);
  for (const k of [-1, 1]) s.shape.tube([[x, y, z - way * long * .3], [x, y + k * long * .16, z - way * long * .55]], long * .05, KOI, 5, true);
  s.shape.box([x - .03, y + long * .1, z - long * .12], [x + .03, y + long * .2, z + long * .1], KOI);
}

function hall(s: S): void {
  const back = face(s, 'z', -16, 1), front = face(s, 'z', 12, -1), aisle = face(s, 'z', -16.4, -1), west = face(s, 'x', -X, 1);
  // the wall before the kitchens: panels of lacquer between the doors, scrolls, and a gilded board over all of it
  for (const [p, q] of [[-10.8, -9.1], [-6.6, -4.7], [-4.5, -2.6], [-2.4, .7], [3.1, 5], [5.2, 7.1], [7.3, 9.2], [9.4, 10.9]] as const) panel(back, p, q, .35, 3.6);
  back(-X, X, 3.9, 4.25, .06, GOLD); for (const x of [-5.6, -1, 4.1, 8.2]) scroll(back, x, 5.2, Math.round(x + 9));
  for (const x of [-10.2, 3.6, 9.6]) scroll(aisle, x, 2.2, Math.round(x + 12)); aisle(-X, X, 4.1, 4.3, .05, GOLD);
  for (const [p, q] of [[-X, -1.8], [1.8, X]] as const) { front(p, q, 4.75, 5, .06, GOLD); front(p, q, .3, .8, .04, LACQUER); } west(-15.8, 11.8, 4.75, 5, .06, GOLD); west(-15.8, 11.8, .3, .8, .04, LACQUER);
  // lanterns under every beam, and a grid of gold on the ceiling
  for (const z of [9, 3, -3, -9]) for (let x = -10; x <= 10; x += 1.45) if (Math.abs(Math.abs(x) - 4.4) > .5) bulb(s, x, 5.5, z);
  for (const x of [-9, -6.6, -2.2, 0, 2.2, 6.6, 9]) s.shape.box([x - .05, 6.24, -16], [x + .05, 6.36, 12], GOLD); for (let z = -14.5; z < 12; z += 2.2) s.shape.box([-X, 6.28, z - .04], [X, 6.38, z + .04], GOLD);
  // the way from the doors to the pool, past it on both sides, and on to the kitchens
  rug(s, -1.5, 1.5, 0, 7.6, 11.7); rug(s, 1.9, 3.7, 0, -15.6, 7.4); rug(s, -3.7, -1.9, 0, -12, 7.4); for (const [x, z] of [[-2.6, 10.9], [2.6, 10.9], [-2.3, -6.4], [10.3, -14.9]] as const) pine(s, x, 0, z, 1.1);
  // what they eat
  for (const [i, [x, z]] of TABLES.entries()) {
    s.shape.tube([[x, .82, z], [x, .98, z]], .12, CHINA, 10, true); s.shape.tube([[x + .1, .92, z], [x + .24, .97, z]], .02, CHINA, 5, true);
    for (let k = 0; k < 6; k++) { const a = k * 1.047 + i, r = k % 2 ? .24 : .52, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; s.shape.tube([[u, .8, v], [u, .87, v]], .085, k % 3 ? CHINA : JADE, 9, true); s.shape.tube([[u, .86, v], [u, .885, v]], .066, k % 2 ? KOI : { scan: 'plain', tint: [.5, .16, .05], wet: .9 }, 8, true); }
  }
  // gold round the pool
  for (const z of [-5.48, -1.5]) s.shape.box([-1.78, .5, z], [1.78, .56, z + .18], GOLD); for (const x of [-1.78, 1.6]) s.shape.box([x, .5, -5.48], [x + .18, .56, -1.32], GOLD);
  for (const z of [6, -1, -12]) s.shape.lamp({ at: [0, 4.9, z], colour: [1, .56, .28], power: 30, reach: 12, kind: 'lamp' });
}
function below(s: S): void {
  const y = DOWN;
  // the tanks: gravel, weed and air along their panes, and the carp close behind them
  for (const [i, [a, b]] of ([[-29.6, -26.2], [-24.8, -21.4], [-20, -17.4]] as const).entries()) for (const [k, x] of [-8.38, -5.22].entries()) {
    const o = k ? -1 : 1; s.shape.box([x - .02, y, a + .08], [x + .02, y + .22, b - .08], P.stone); s.shape.box([x - .02, y + 1.7, a + .08], [x + .02, y + 1.74, b - .08], FOAM);
    for (let j = 0; j < 4; j++) koi(s, x + o * .02, y + .5 + ((j * 5 + i * 3 + k) % 4) * .32, a + .5 + j * (b - a - 1) / 3, .5 + (j % 3) * .12, (j + i + k) % 2 ? 1 : -1);
    for (let j = 0; j < 6; j++) { const z = a + .3 + ((j * 37 + i * 11 + k * 5) % 17) / 17 * (b - a - .6); s.shape.tube([[x, y + .2, z], [x + o * .015, y + .5 + j * .05, z + .05], [x, y + .75 + j * .11, z - .03]], .02, LEAF, 4); s.shape.tube([[x, y + 1 + j * .1, z + .2], [x, y + 1.03 + j * .1, z + .2]], .02, FOAM, 5, true); }
  }
  // where the blades live: blankets, coats on pegs, mats, cords of lanterns, and what they believe in
  const cloths: readonly Paint[] = [RUG, { scan: 'plain', tint: [.1, .16, .3] }, { scan: 'plain', tint: [.3, .24, .1] }, { scan: 'plain', tint: [.1, .24, .18] }];
  for (const [i, x] of [-X + .55, X - .55].entries()) for (const [j, z] of [-14.2, -11.8, -9.4, -7].entries()) for (const [k, h] of [.62, 1.62].entries()) { s.shape.box([x - .47, y + h, z - .55], [x + .47, y + h + .07, z + .92], cloths[(i + j + k) % 4]!, { bevel: .03 }); s.shape.box([x - .34, y + h, z - .92], [x + .34, y + h + .13, z - .62], PAPER, { bevel: .05 }); }
  const north = face(s, 'z', -15.8, 1), south = face(s, 'z', -2.2, -1); for (const x of [-3, 0, 2.6]) scroll(north, x, y + 2.3, Math.round(x + 5)); north(-10.4, -6.8, y + 3, y + 3.2, .06, GOLD);
  for (const [i, x] of [-8.6, -7.8, -7, -3.6, -2.8, 2.4, 3.2, 6.6, 7.4].entries()) { south(x - .04, x + .04, y + 1.9, y + 1.96, .14, GOLD); south(x - .24, x + .24, y + .85, y + 1.88, .1, cloths[i % 4]!); }
  rug(s, -2.6, 2.6, y, -11.8, -7.6, cloths[1]); rug(s, -9.6, -8.2, y, -14.6, -6.6, cloths[2]); rug(s, 8.2, 9.6, y, -14.6, -6.6, cloths[3]); cord(s, [-9.8, -1.1, -12.6], [9.8, -1.1, -12.6], 9, .35); cord(s, [-9.8, -1.1, -6.4], [9.8, -1.1, -6.4], 9, .35);
  for (let i = 0; i < 9; i++) { const u = -.9 + i * .22, v = -9.95 + (i % 3) * .3; s.shape.box([u, y + .765, v], [u + .12, y + .775, v + .17], i % 2 ? PAPER : CHINA); }
  for (const x of [-6.4, 6.4]) s.shape.lamp({ at: [x, y + 2.9, -9.6], colour: [1, .5, .24], power: 20, reach: 9, kind: 'lamp' }); cord(s, [-9.8, -1.1, 1.6], [9.8, -1.1, 6.8], 10, .4);
}
/** Under the stair the house plays too, for smaller money: two of the crates there have a round board with green cloth on them, tiles and coins, and a lamp hung low; gilded panels on the walls, and a rug from door to door.
 *  (nothing one could walk against is new: the floors are baked) */
function backRoom(s: S): void {
  const y = DOWN, north = face(s, 'z', -1.8, 1), south = face(s, 'z', 12, -1), east = face(s, 'x', X, -1);
  for (const [p, q] of [[-10.6, -8.2], [-8, -5.6], [-5.4, -3.3], [-3.1, -1.3], [1.1, 3.1], [3.3, 5.4], [5.6, 8], [8.2, 10.6]] as const) panel(north, p, q, y + .3, y + 3.3); north(-X, X, y + 3.6, y + 3.8, .06, GOLD);
  for (let x = -10.7; x < 10.5; x += 3.1) panel(south, x, x + 2.9, y + .15, y + 1.34); for (const [p, q] of [[-1.5, 1], [1.2, 3.6], [3.8, 5.9], [8.1, 11.6]] as const) panel(east, p, q, y + .15, y + 1.34);
  rug(s, -1.4, 1.4, y, -1.5, 8.4); rug(s, 2.1, 5.7, y, 7.9, 11.6); rug(s, 6.1, 9.9, y, -1.4, 2.2);
  for (const [i, [x, z, h]] of ([[3.8, 9.4, .7], [8.2, .2, .8]] as const).entries()) {
    const at = y + h; s.shape.tube([[x, at, z], [x, at + .06, z]], .84, LACQUER, 24, true); s.shape.tube([[x, at + .06, z], [x, at + .068, z]], .76, JADE, 24, true);
    for (let k = 0; k < 4; k++) s.shape.at([x, at + .068, z], k * 90 + i * 20, () => { for (let j = 0; j < 7; j++) s.shape.box([-.27 + j * .078, 0, .46], [-.2 + j * .078, .09, .51], CHINA); if (k % 2) for (let j = 0; j < 4; j++) s.shape.box([.4, j * .016, .34], [.47, j * .016 + .013, .41], GOLD); });
    for (let k = 0; k < 11; k++) { const u = k * 2.4 + i, r = .1 + (k % 4) * .07; s.shape.box([x + Math.cos(u) * r - .035, at + .068, z + Math.sin(u) * r - .025], [x + Math.cos(u) * r + .035, at + .1, z + Math.sin(u) * r + .025], k % 3 ? CHINA : GOLD); }
    s.shape.tube([[x, -.52, z], [x, y + 2.42, z]], .012, DARK, 4); s.shape.tube([[x, y + 2.42, z], [x, y + 2.36, z], [x, y + 2.16, z]], .3, LACQUER, 14, true); s.shape.tube([[x, y + 2.16, z], [x, y + 2.13, z]], .27, GLOW, 14, true); s.shape.lamp({ at: [x, y + 2, z], colour: [1, .72, .4], power: 16, reach: 5, kind: 'lamp' });
  }
}
function above(s: S): void {
  const y = UP, back = face(s, 'z', -7.8, 1), front = face(s, 'z', 12, -1);
  for (const [p, q] of [[-10.8, -8.3], [-8.1, -5.4], [-5.2, -3.2], [-3, -1.2], [1.2, 3], [3.2, 5.2], [5.4, 8.1], [8.3, 10.8]] as const) panel(back, p, q, y + .3, y + 3.3); back(-X, X, y + 3.6, y + 3.9, .06, GOLD); front(-8, X, y + 3.95, y + 4.15, .06, GOLD);
  for (const z of [-4.6, 1.4, 7.4]) { s.shape.box([-X, y + 4.2, z - .1], [X, y + 4.45, z + .1], DARK); for (let x = -10; x <= 10; x += 1.45) if (Math.abs(Math.abs(x) - 4.4) > .5) bulb(s, x, y + 3.75, z, .15); }
  rug(s, -1.3, 1.3, y, -7.4, -2.8); rug(s, -10.2, -6, y, 9.2, 11.6); rug(s, -5.8, -2.6, y, -7.2, 11.4); rug(s, 2.6, 5.8, y, -7.2, 11.4);
  // the private rooms, and the counting room
  for (const k of [-1, 1] as const) { rug(s, k * 6.6 - 1.9, k * 6.6 + 1.9, y, -13.8, -10.2); const w = face(s, 'x', k * 1.6, k); scroll(w, -14.6, y + 2, 3 + k); scroll(w, -9.4, y + 2, 5 + k); pine(s, k * 10.2, y, -15, .9); }
  const books = face(s, 'z', -16.2, -1); for (const x of [-7.6, -4.6, 4.6, 7.6]) scroll(books, x, y + 2.3, Math.round(x + 8)); rug(s, -4.4, 4.4, y, -25.8, -21.4, JADE);
}
/** the deck is a garden for the night: cords of lanterns from the winches to the pavilion, a table under it, pines in their pots, and a runner from the stair */
function garden(s: S): void {
  const y = ROOF;
  for (const x of [-9.6, 9.6]) { const u = x < 0 ? -3.6 : 3.6; cord(s, [x, y + 3.3, -28.6], [u, y + 3.5, -13], 9, .8); cord(s, [x, y + 3.3, 9.6], [u, y + 3.5, -6.2], 9, .8); cord(s, [x, y + 3.2, -28.6], [x, y + 3.2, 9.6], 18, 1); }
  rug(s, -4.4, -2.6, y, -30.6, -13.4); rug(s, -2.4, 2.4, y, -12, -7.2); for (const [x, z] of [[-3.9, -5.4], [3.9, -5.4], [-3.9, -13.8], [4.4, -13.8], [-11, -20], [-11, 0], [11, -22], [11, 2], [0, 12.2], [-5, 12.2], [5, 12.2]] as const) pine(s, x, y, z, 1.25);
  s.shape.tube([[0, y + .7, -9.6], [0, y + .77, -9.6]], .9, LACQUER, 24, true); s.shape.tube([[0, y, -9.6], [0, y + .7, -9.6]], .14, GOLD, 9); s.shape.tube([[0, y + .77, -9.6], [0, y + .95, -9.6]], .13, CHINA, 10, true);
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78, u = Math.cos(a) * 1.3, v = -9.6 + Math.sin(a) * 1.3; s.shape.tube([[u, y, v], [u, y + .45, v]], .2, JADE, 10, true); }
  for (const x of [-3.4, 3.4]) s.shape.box([x - .04, y + 2.9, -13], [x + .04, y + 3.4, -6.2], GOLD); for (const z of [-13, -6.2]) { s.shape.box([-3.4, y + 2.9, z - .04], [3.4, y + 3.4, z + .04], LACQUER); for (let x = -3; x <= 3; x += .5) s.shape.box([x - .02, y + 2.95, z - .06], [x + .02, y + 3.35, z + .06], GOLD); }
  for (const [x, z] of [[-6.6, -21], [6.6, -21], [-6.6, 2], [6.6, 2]] as const) s.shape.lamp({ at: [x, y + 3, z], colour: [1, .5, .24], power: 24, reach: 11, kind: 'lamp' });
}
export function dress(s: S): void { hall(s); below(s); backRoom(s); above(s); garden(s); }
