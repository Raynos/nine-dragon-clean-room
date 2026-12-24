// The boats one buys from: a flat hull with its ends drawn up, a roof of woven mats on hoops over one end, a lamp under it and one on a pole, and what is sold. The hull swims (`hull`, a mover of
// the look), the wares lie on it (`wares`, for the worker): it moves by a centimetre, so nobody sees them part.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { basket, gasBottle, plasticCrate, type Goods } from '../../look/things/market';
import { DECK, FLATS, ROOF, WATER, onFlat, type Flat } from './where';

const OLD: Paint = { scan: 'wood-dark', tint: [1, .74, .5], grime: .6, wet: .4 }, CANE: Paint = { scan: 'plain', tint: [.4, .27, .12], grime: .5, wet: .1 }, IRON: Paint = { scan: 'metal-flaking', tint: [.3, .29, .28], grime: .8, wet: .4 }, FIRE: Paint = { scan: 'plain', tint: [1, .3, .05], glow: 1.6 }, SOUP: Paint = { scan: 'plain', tint: [.5, .26, .08], wet: .9 }, CHINA: Paint = { scan: 'plain', tint: [.7, .74, .76], wet: .7 };
const HULLS: readonly Paint['tint'][] = [[.42, 1.05, .95], [2, .46, .32], [.5, .74, 1.3], [1.5, 1, .36], [.62, 1.1, .5], [1.1, .8, .62]];
/** a lantern's paper: gold, rose, or the green of a fish lamp */
export const GLOW = { gold: [1, .42, .1], rose: [1, .15, .05], green: [.12, .85, .5] } as const;
const colours = ([, , , , , , kind]: Flat, k: number): readonly [readonly [number, number, number], readonly [number, number, number]] => [kind === 'fish' || kind === 'eels' ? GLOW.green : GLOW.gold, k % 2 ? GLOW.rose : GLOW.gold];
/** where its two lamps hang, across and along it and over the deck: at the mouth of the roof, and on the pole at the other end */
const hangs = ([, , , long, wide, , , roof]: Flat): readonly [V3, V3] => [[0, 1.42, roof * (long / 2 - ROOF.long - .35) - roof * .12], [-wide / 2 + .1, 1.62, -roof * (long / 2 - .8)]];
/** every lamp on these boats, in the city: for the light and for the water */
export const lampsOfFlats = (): { at: V3; colour: readonly [number, number, number] }[] => FLATS.flatMap((f, k) => { const c = colours(f, k); return hangs(f).map(([u, y, v], i) => { const [x, z] = onFlat(f, u, v); return { at: [x, DECK + y - .16, z] as V3, colour: c[i]! }; }); });

const TASSEL: Paint = { scan: 'plain', tint: [.42, .05, .03] };
/** a small paper lantern about the origin, its hoops dark through the paper */
export function paper(s: Shape, r: number, colour: readonly [number, number, number]): void {
  const n = 14, m = 8, at = (j: number, k: number): V3 => { const f = j / m * Math.PI, w = r * (.45 + .55 * Math.sin(f)) + (j % 2 ? .006 : 0), a = k / n * 6.2832; return [Math.cos(a) * w, -Math.cos(f) * r * 1.05, Math.sin(a) * w]; };
  for (let j = 0; j < m; j++) { const t = (j % 2 ? 1 : .6) * (.55 + .5 * Math.sin(j / m * 2.6 + .4)), p: Paint = { scan: 'plain', tint: [colour[0] * t, colour[1] * t, colour[2] * t], glow: .22 }; for (let k = 0; k < n; k++) s.quad(at(j, k + 1), at(j, k), at(j + 1, k), at(j + 1, k + 1), p); }
  for (const e of [-1, 1]) s.tube([[0, e * r * 1.05 - .012, 0], [0, e * r * 1.05 + .012, 0]], r * .5, OLD, 8, true); s.tube([[0, r, 0], [0, .2, 0]], .004, IRON, 3); s.tube([[0, -r, 0], [0, -r - .16, 0]], .01, TASSEL, 4);
}
/** its hull with the roof and lamps, about its own middle and its deck: length along z */
export function hull(f: Flat, k: number): Shape {
  const s = new Shape(), [, , , long, wide, , , roof] = f, half = long / 2, w = wide / 2, N = 10, paint: Paint = { scan: 'wood-dark', tint: HULLS[k % HULLS.length]!, grime: .6, wet: .55 }, inside: Paint = { ...paint, tint: [.5, .4, .3] };
  const at = (i: number): { z: number; w: number; rim: number; low: number } => { const t = i / N * 2 - 1, a = Math.abs(t); return { z: t * half, w: w * (1 - .5 * a ** 5), rim: .1 + .42 * a ** 5, low: WATER - DECK - .3 + .55 * a ** 6 }; };
  for (let i = 0; i < N; i++) { const a = at(i), b = at(i + 1); for (const e of [-1, 1]) {
    const lo = (q: typeof a): V3 => [e * q.w * .78, q.low, q.z], hi = (q: typeof a): V3 => [e * q.w, q.rim, q.z], inn = (q: typeof a): V3 => [e * (q.w - .05), q.rim, q.z], foot = (q: typeof a): V3 => [e * (q.w - .06), -.03, q.z];
    if (e > 0) { s.quad(lo(b), lo(a), hi(a), hi(b), paint); s.quad(foot(a), foot(b), inn(b), inn(a), inside); } else { s.quad(lo(a), lo(b), hi(b), hi(a), paint); s.quad(foot(b), foot(a), inn(a), inn(b), inside); }
  } }
  for (const e of [-1, 1]) s.tube(Array.from({ length: N + 1 }, (_, i): V3 => { const q = at(i); return [e * (q.w - .02), q.rim, q.z]; }), .038, OLD, 6);
  for (const i of [0, N]) { const q = at(i), d = i ? 1 : -1; const c: V3[] = [[-q.w * .78, q.low, q.z], [q.w * .78, q.low, q.z], [q.w, q.rim, q.z], [-q.w, q.rim, q.z]]; if (d > 0) s.quad(c[0]!, c[1]!, c[2]!, c[3]!, paint); else s.quad(c[1]!, c[0]!, c[3]!, c[2]!, paint); s.box([-q.w - .05, q.rim - .03, q.z - .05], [q.w + .05, q.rim + .05, q.z + .05], OLD, { bevel: .015 }); }
  const n = Math.round((long - .5) / .22); for (let i = 0; i < n; i++) { const z0 = -half + .25 + i * .22, a = Math.abs((z0 + .11) / half), x = w * (1 - .5 * a ** 5) - .06, t = .6 + hash2(k + 31, i) * .6; s.box([-x, -.05, z0 + .005], [x, 0, z0 + .215], { scan: 'wood-planks', tint: [.8 * t, .6 * t, .42 * t], grime: .6, wet: .45 }, { bevel: .005 }); }
  // the roof: mats on hoops
  const far = roof * (half - .35), near = far - roof * ROOF.long, M = 9, on = (j: number, grow = 0): readonly [number, number] => { const a = j / M * Math.PI; return [-Math.cos(a) * (w - .07 + grow), .12 + Math.sin(a) ** .8 * (ROOF.high - .12 + grow)]; };
  for (let j = 0; j < M; j++) { const [x0, y0] = on(j), [x1, y1] = on(j + 1), t = .75 + hash2(k, j) * .4, mat: Paint = { scan: 'wood-planks', tint: [.95 * t, .68 * t, .34 * t], grime: .5, wet: .1 }, lo = Math.min(near, far), hi = Math.max(near, far); s.quad([x0, y0, hi], [x0, y0, lo], [x1, y1, lo], [x1, y1, hi], mat); s.quad([x0, y0, lo], [x0, y0, hi], [x1, y1, hi], [x1, y1, lo], { ...mat, tint: [.5 * t, .36 * t, .2 * t] }); }
  for (let i = 0; i <= 4; i++) { const z = far + (near - far) * i / 4; s.tube(Array.from({ length: M + 1 }, (_, j): V3 => { const [x, y] = on(j, .012); return [x, y, z]; }), i % 4 ? .012 : .022, CANE, 5); }
  // the lamps
  const [one, two] = hangs(f), [ca, cb] = colours(f, k); s.tube([[0, ROOF.high + .02, near + roof * .02], [0, ROOF.high - .02, one[2]]], .014, CANE, 5); s.at(one, 0, () => paper(s, .15, ca)); s.tube([[two[0], -.1, two[2]], [two[0] + .02, 1.98, two[2]], [two[0] + .1, 2.02, two[2]]], .025, OLD, 6); s.at(two, 0, () => paper(s, .15, cb));
  s.lamps.length = 0; return s;
}
const GOODS: Record<'fish' | 'fruit', readonly Goods[]> = { fish: ['fish', 'fish', 'limes', 'fish'], fruit: ['oranges', 'mangoes', 'greens', 'tomatoes'] };
/** a stove of brick with its fire: on it a wide pot of soup, or two kettles */
export function stove(s: Shape, cook: boolean): void {
  s.box([-.27, 0, -.3], [.27, .42, .3], { scan: 'concrete-stained', tint: [.62, .34, .26], grime: .7 }, { bevel: .02 }); s.box([.268, .1, -.14], [.276, .3, .14], FIRE);
  if (cook) { s.tube([[0, .42, 0], [0, .74, 0]], .27, IRON, 16, true); s.tube([[0, .72, 0], [0, .752, 0]], .245, SOUP, 16, true); s.tube([[.1, .74, .05], [.24, 1.1, .16]], .012, OLD, 5); }
  else for (const q of [-.13, .15]) { s.tube([[0, .42, q], [0, .6, q]], .11, IRON, 11, true); s.tube([[.09, .5, q], [.2, .62, q]], .02, IRON, 6); }
}
/** what is sold: along the one side, so that the other stays free to walk */
export function wares(b: Block): void {
  const s = b.walls; for (const { at, colour } of lampsOfFlats()) s.lamp({ at, colour, power: 11, reach: 5.5, kind: 'lamp' });
  for (const [k, f] of FLATS.entries()) { const [, x, z, long, wide, turn, kind, roof] = f, u = -wide / 2 + .36, from = -roof * (long / 2 - 1.15), step = roof * .5; b.at([x, DECK, z], turn, () => {
    const put = (i: number, draw: () => void, up = 0): void => b.at([u, up, from + i * step], hash2(k, i) * 30, draw), r = (i: number): number => 900 + k * 17 + i;
    if (kind === 'fish' || kind === 'fruit') for (let i = 0; i < 3; i++) { const full = GOODS[kind][(i + k) % 4]!; put(i, () => { basket(s, { seed: r(i), size: .56, tall: i % 2 ? .3 : .42, full, near: 1 }, b.goods); }); }
    else if (kind === 'eels') { for (const i of [0, 1]) put(i, () => { basket(s, { seed: r(i), size: .52, tall: .5, full: i % 2 ? 'lid' : 'fish', near: 1 }, b.goods); }); put(2, () => { plasticCrate(s, { seed: r(3), colour: 'blue' }); }); put(2, () => { plasticCrate(s, { seed: r(4), colour: 'red' }); }, .28); }
    else if (kind === 'cloth') for (let i = 0; i < 3; i++) put(i, () => { for (let j = 0; j < 5 + i % 2 * 2; j++) s.box([-.24, j * .075, -.2], [.24, j * .075 + .068, .2], { scan: 'plain', tint: [.08 + hash2(k + j, i) * .5, .06 + hash2(i, j + 5) * .3, .06 + hash2(j, i + 9) * .34], wet: .1, grime: .3 }, { bevel: .025 }); });
    else {
      // the stove, and bowls beside it
      const cook = kind === 'cook'; b.at([cook ? -.3 : -.34, 0, -roof * (cook ? .2 : .3)], 0, () => { stove(s, cook); });
      for (let i = 0; i < 4; i++) b.at([u + .02, 0, from + i * .17 * roof], 0, () => { for (let j = 0; j < 2 + i % 3; j++) s.tube([[0, .3 + j * .055, 0], [0, .345 + j * .055, 0]], .07, CHINA, 10, true); if (!(i % 4)) s.box([-.12, 0, -.1], [.12, .3, .1], OLD); }); s.box([u - .14, .27, Math.min(from - .1 * roof, from + .6 * roof)], [u + .18, .3, Math.max(from - .1 * roof, from + .6 * roof)], OLD, { bevel: .01 }); b.at([.3, 0, roof * (long / 2 - .75)], 0, () => { gasBottle(s, { seed: r(2) }); });
    }
  }); }
}
/** the decks, the back of the roofs (whoever sells sits in its mouth), and the wares he walks round */
export const flatSolids = (): Solid[] => FLATS.flatMap((f): Solid[] => {
  const [, , , long, wide, turn, , roof] = f, box = (tone: Solid['tone'], u: number, v: number, hu: number, hv: number, y0: number, y1: number): Solid => { const [x, z] = onFlat(f, u, v); return { tone, x, y: DECK + (y0 + y1) / 2, z, hx: turn === 90 ? hv : hu, hy: (y1 - y0) / 2, hz: turn === 90 ? hu : hv }; };
  return [box('floor', 0, 0, wide / 2 - .04, long / 2 - .12, -.25, 0), box('wall', 0, roof * (long / 2 - .9), wide / 2 - .06, .55, 0, ROOF.high), box('wall', -wide / 2 + .32, -roof * (long / 2 - 1.65), .26, .8, 0, .5)];
});
