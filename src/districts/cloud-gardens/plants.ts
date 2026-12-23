// What grows here and nowhere else in the city: pines cut into clouds, clipped hedges, a mown lawn, and a wall of bamboo that is rooted on the shelf far below.
// All leaves are the leaf kit's (src/look/green/green.ts), two triangles each: they are small and stand close. The dark inside of a bush is a plain body in the walls.
//
// Triangles: a pine 5,000, a metre of hedge 230, a stalk of bamboo 140, a square metre of lawn 60.
import type { Green, RGB } from '../../look/green/green';
import type { Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { between, plain, turned, type Dice } from '../../look/things/make';
import type { Rect, XZ } from './where';

const DARK = plain([.012, .03, .012], { wet: 0, grime: .2 }), /** what one sees between a cloud's leaves */ HEART = plain([.03, .06, .024], { wet: 0, grime: .2 }), BARK: RGB = [.2, .13, .08], PINE: readonly RGB[] = [[.62, .82, .5], [.5, .74, .46], [.72, .88, .5]];
const unit = (x: number, y: number, z: number): V3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
/** one small leaf that lies on a clipped face: `N` is the way that face looks */
function clipped(g: Green, r: Dice, at: V3, N: V3, long: number, tint: RGB, open: number, sway: number): void {
  const yaw = Math.atan2(N[2], N[0]) + between(r, -1.3, 1.3), k = between(r, .72, 1.25);
  g.leaf({ at, long: long * between(r, .75, 1.25), kind: 'small', near: 0, yaw, rise: N[1] * .7 + between(r, -.35, .6), droop: between(r, .1, .7), roll: between(r, -.6, .6), fold: .25, tint: [tint[0] * k, tint[1] * k, tint[2] * k], open, sway, beat: r(), out: N, round: .7 });
}
/** one cloud: a flat cushion, round above and nearly level below */
function cushion(g: Green, s: Shape, r: Dice, at: V3, wide: number, high: number, tint: RGB): void {
  turned(s, [at[0], at[1] - high * .3, at[2]], [[.02, high * .16], [wide * .5, high * .2], [wide * .72, high * .42], [wide * .55, high * .8], [wide * .2, high * 1.05], [0, high * 1.08]], HEART, 9);
  const n = Math.round(wide * wide * 470);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.2832, below = i % 4 === 0, q = below ? Math.sqrt(between(r, .02, 1)) : Math.sqrt(r()), lump = 1 + .1 * Math.sin(a * 3 + at[0]) + .07 * Math.sin(a * 7 + at[2]), h = below ? -.3 + .12 * q * q : Math.sqrt(Math.max(0, 1 - q * q)) - .16, N = unit(Math.cos(a) * q, below ? -.8 : .35 + h * 1.4, Math.sin(a) * q);
    clipped(g, r, [at[0] + Math.cos(a) * q * wide * lump, at[1] + h * high, at[2] + Math.sin(a) * q * wide * lump], N, .15, tint, below ? .6 : .55 + .45 * Math.max(0, N[1]), .25);
  }
}
/** a pine that has been cut for a hundred years: a bent trunk, bare arms, and a cloud at the end of each */
export function cloudPine(g: Green, s: Shape, seed: number, [x, z]: XZ, y: number, high: number, lean: number): void {
  const r = dice(seed * 53 + 17), a = lean * Math.PI / 180, tint = PINE[seed % 3]!, out = high * .2, trunk = (t: number): V3 => [x + Math.cos(a) * out * Math.sin(t * 2.6) + Math.sin(a) * out * .45 * Math.sin(t * 6), y + high * .9 * t, z + Math.sin(a) * out * Math.sin(t * 2.6) - Math.cos(a) * out * .45 * Math.sin(t * 6)];
  g.stem(Array.from({ length: 9 }, (_, i) => trunk(i / 8)), high * .04, BARK, { sides: 7, sway: .02 });
  for (let k = 0; k < 5; k++) { const b = k * 1.2566 + a; g.stem([[x, y + .16, z], [x + Math.cos(b) * high * .07, y + .06, z + Math.sin(b) * high * .07], [x + Math.cos(b) * high * .13, y - .03, z + Math.sin(b) * high * .13]], high * .018, BARK, { sides: 5 }); }
  const arms = high > 3 ? 7 : 5;
  for (let i = 0; i < arms; i++) {
    const t = .34 + .52 * i / (arms - 1), from = trunk(t), b = a + i * 2.4, reach = high * (.36 - .2 * (t - .34) / .52) * between(r, .85, 1.15), to: V3 = [from[0] + Math.cos(b) * reach, from[1] + high * between(r, .02, .07), from[2] + Math.sin(b) * reach];
    g.stem([from, [(from[0] + to[0]) / 2, from[1] - high * .012, (from[2] + to[2]) / 2], to], high * .016, BARK, { sides: 5, sway: .1 }); cushion(g, s, r, [to[0], to[1] + .08, to[2]], high * between(r, .17, .22), high * .09, tint);
  }
  const top = trunk(1); cushion(g, s, r, [top[0], top[1] + .05, top[2]], high * .2, high * .12, tint);
}
/** a hedge from one place to another, cut square with its edges a little rounded */
export function hedge(g: Green, s: Shape, seed: number, from: XZ, to: XZ, y: number, half: number, high: number): void {
  const r = dice(seed * 59 + 5), dx = to[0] - from[0], dz = to[1] - from[1], long = Math.hypot(dx, dz), ux = dx / long, uz = dz / long, turn = Math.atan2(-uz, ux) * 180 / Math.PI;
  s.at([from[0], y, from[1]], turn, () => { s.box([.04, 0, -half + .06], [long - .04, high - .06, half - .06], DARK, { skip: 'y' }); });
  const round = 2 * high + 2 * half, n = Math.round((long * round + 4 * half * high) * 125);
  for (let i = 0; i < n; i++) {
    const end = r() < 4 * half * high / (long * round + 4 * half * high), u = end ? (r() < .5 ? 0 : long) : r() * long, q = r() * round, side = q < high ? -1 : q < high * 2 ? 1 : 0, across = end ? between(r, -half, half) : side ? side * half : between(r, -half, half), up = end ? r() * high : side ? (q % high) : high, N: V3 = end ? [ux * (u ? 1 : -1), .3, uz * (u ? 1 : -1)] : side ? [-uz * side, .3, ux * side] : [0, 1, 0], off = between(r, -.05, .035);
    clipped(g, r, [from[0] + ux * u - uz * across + N[0] * off, y + Math.max(.02, up + N[1] * off), from[1] + uz * u + ux * across + N[2] * off], unit(...N), .105, [.7, .95, .5], side || end ? .45 + .4 * up / high : 1, .12);
  }
}
/** stalks of bamboo over a strip of ground, as dense as a wall: they stand on the shelf below, and only their crowns are seen from the garden */
export function bamboo(g: Green, seed: number, { x0, x1, z0, z1 }: Rect, y: number, high: number, count: number): void {
  const r = dice(seed * 61 + 3), kinds: readonly RGB[] = [[.95, 1.1, .5], [.75, .98, .45], [1.15, 1.12, .5]];
  for (let i = 0; i < count; i++) {
    const x = between(r, x0, x1), z = between(r, z0, z1), h = high * between(r, .72, 1.08), a = r() * 6.28, bow = h * between(r, .05, .16), tint = kinds[i % 3]!, beat = r(), at = (t: number): V3 => [x + Math.cos(a) * bow * t ** 2.6, y + h * t * (1 - .05 * t * t), z + Math.sin(a) * bow * t ** 2.6];
    g.stem([0, .35, .6, .8, .92, 1].map(at), .045, r() < .3 ? [.42, .42, .12] : [.2, .36, .1], { sides: 4, sway: .7, beat });
    for (let k = 0; k < 46; k++) { const t = .42 + .58 * ((k + r()) / 46) ** .8, c = at(t), b = r() * 6.28, d = h * .055 * (1.25 - t) * between(r, .3, 1.6), m = between(r, .75, 1.25); g.leaf({ at: [c[0] + Math.cos(b) * d, c[1] + between(r, -.25, .2), c[2] + Math.sin(b) * d], long: between(r, .4, .68), kind: 'long', near: 0, yaw: b + between(r, -.7, .7), rise: between(r, -.5, .35), droop: between(r, .4, 1.1), roll: between(r, -.5, .5), fold: .2, wide: 1.1, tint: [tint[0] * m, tint[1] * m, tint[2] * m], open: .4 + .6 * t, sway: .9, beat }); }
  }
}
/** The blades that stand up out of the turf (turf.ts), one triangle each, more of them at the edges where one sees them from the side. `free` says where none may grow */
export function blades(g: Green, seed: number, lawn: Rect, y: number, free: (x: number, z: number) => boolean = () => true): void {
  const r = dice(seed * 67 + 1), { x0, x1, z0, z1 } = lawn, [pu, pv] = [.00390625, .9947916666666666];
  const blade = (x: number, z: number, h: number): void => { if (!free(x, z)) return; const a = r() * 6.28, w = between(r, .006, .013), c = Math.cos(a) * w, q = Math.sin(a) * w, lean = h * .5, k = between(r, .7, 1.35), tint: RGB = [.09 * k * between(r, .8, 1.5), .19 * k, .035 * k], beat = r(), n: V3 = [Math.cos(a + 1.57) * .3, .95, Math.sin(a + 1.57) * .3];
    const A = g.point([x - c, y, z - q], n, pu, pv, [tint[0] * .55, tint[1] * .55, tint[2] * .55], .6, 0, beat), B = g.point([x + c, y, z + q], n, pu, pv, [tint[0] * .55, tint[1] * .55, tint[2] * .55], .6, 0, beat), C = g.point([x + between(r, -lean, lean), y + h, z + between(r, -lean, lean)], n, pu, pv, tint, 1, .25, beat); g.tri(A, B, C); };
  for (let i = 0, n = Math.round((x1 - x0) * (z1 - z0) * 48); i < n; i++) blade(between(r, x0, x1), between(r, z0, z1), between(r, .03, .06));
  const round = 2 * (x1 - x0 + z1 - z0); for (let i = 0, n = Math.round(round * 70); i < n; i++) { const q = r() * round, w = x1 - x0, d = z1 - z0, off = between(r, 0, .12), [x, z] = q < w ? [x0 + q, z0 + off] : q < 2 * w ? [x0 + q - w, z1 - off] : q < 2 * w + d ? [x0 + off, z0 + q - 2 * w] : [x1 - off, z0 + q - 2 * w - d]; blade(x, z, between(r, .04, .085)); }
}
