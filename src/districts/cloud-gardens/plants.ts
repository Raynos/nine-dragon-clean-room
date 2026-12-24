// What grows here and nowhere else in the city: pines cut into clouds, clipped hedges, a mown lawn, and a wall of bamboo that is rooted on the shelf far below.
// All leaves are the leaf kit's (src/look/green/green.ts), two triangles each, a pine's needle one: they are small and stand close. The dark inside of a bush is a plain body in the walls.
//
// Triangles: a pine 4.4 m high 8,600 with leaves, 22,700 with needles, 10,100 with needles for 15 m and more, a metre of hedge 230, a stalk of bamboo 140, a square metre of lawn 60.
import type { Green, RGB } from '../../look/green/green';
import type { Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { between, plain, turned, type Dice } from '../../look/things/make';
import type { Rect, XZ } from './where';

const /** what one sees between the leaves of a cloud and of a hedge */ HEART = plain([.045, .085, .034], { wet: 0, grime: .2 }), BARK: RGB = [.085, .05, .032], /** a pine's needles: beneath, in the middle, and on the upper tips (linear) */ NEEDLE: readonly RGB[] = [[.012, .045, .022], [.08, .2, .065], [.27, .37, .085]], PINE: readonly RGB[] = [[.62, .82, .5], [.5, .74, .46], [.72, .88, .5]];
const unit = (x: number, y: number, z: number): V3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
/** one small leaf that lies on a clipped face: `N` is the way that face looks. `hangs`: down along an upright face, for one that points out of it is seen from its edge only */
function clipped(g: Green, r: Dice, at: V3, N: V3, long: number, tint: RGB, open: number, sway: number, hangs = false): void {
  const yaw = Math.atan2(N[2], N[0]) + between(r, -1.3, 1.3) * (hangs ? .6 : 1), k = between(r, .72, 1.25);
  g.leaf({ at, long: long * between(r, .75, 1.25), kind: 'small', near: 0, yaw, rise: hangs ? between(r, -1.3, -.55) : N[1] * .7 + between(r, -.35, .6), droop: between(r, .1, .7) * (hangs ? .4 : 1), roll: between(r, -.6, .6), fold: .25, tint: [tint[0] * k, tint[1] * k, tint[2] * k], open, sway, beat: r(), out: N, round: .7 });
}
/** one cloud: a flat cushion, round above and nearly level below */
function cushion(g: Green, s: Shape, r: Dice, at: V3, wide: number, high: number, tint: RGB): void {
  turned(s, [at[0], at[1] - high * .3, at[2]], [[.02, high * .3], [wide * .34, high * .36], [wide * .52, high * .55], [wide * .42, high * .82], [wide * .16, high * .98], [0, high]], HEART, 8);
  const n = Math.round(wide * wide * 640);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.2832, below = i % 5 < 2, q = below ? Math.sqrt(between(r, .02, 1)) : Math.sqrt(r()), lump = 1 + .1 * Math.sin(a * 3 + at[0]) + .07 * Math.sin(a * 7 + at[2]), h = below ? -.3 + .12 * q * q : Math.sqrt(Math.max(0, 1 - q * q)) - .16, N = unit(Math.cos(a) * q, below ? -.8 : .35 + h * 1.4, Math.sin(a) * q);
    clipped(g, r, [at[0] + Math.cos(a) * q * wide * lump, at[1] + h * high, at[2] + Math.sin(a) * q * wide * lump], N, .15, tint, below ? .6 : .55 + .45 * Math.max(0, N[1]), .25);
  }
}
/** a tuft of needles: thin blades, one triangle each, that open like a brush round `N` */
function tuft(g: Green, r: Dice, at: V3, N: V3, long: number, light: number, open: number, thick = 1): void {
  const beat = r(), [pu, pv] = [.00390625, .9947916666666666], flat = Math.hypot(N[0], N[2]) < .05, A = unit(flat ? 1 : -N[2], 0, flat ? 0 : N[0]), B: V3 = [N[1] * A[2] - N[2] * A[1], N[2] * A[0] - N[0] * A[2], N[0] * A[1] - N[1] * A[0]], start = r() * 6.2832;
  const mix = (t: number): RGB => { const k = Math.min(1, Math.max(0, t)) * 2, a = NEEDLE[k < 1 ? 0 : 1]!, b = NEEDLE[k < 1 ? 1 : 2]!, f = k < 1 ? k : k - 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }, foot = mix(light - .35), tip = mix(light + between(r, -.08, .22));
  for (let i = 0; i < 6; i++) {
    const b = start + i * 1.0472 + between(r, -.3, .3), wide = between(r, .35, 1.05), l = long * between(r, .75, 1.2), way = unit(N[0] + (A[0] * Math.cos(b) + B[0] * Math.sin(b)) * wide, N[1] + (A[1] * Math.cos(b) + B[1] * Math.sin(b)) * wide, N[2] + (A[2] * Math.cos(b) + B[2] * Math.sin(b)) * wide), w = .0065 * thick, s: V3 = [(A[0] * -Math.sin(b) + B[0] * Math.cos(b)) * w, (A[1] * -Math.sin(b) + B[1] * Math.cos(b)) * w, (A[2] * -Math.sin(b) + B[2] * Math.cos(b)) * w], /* (what hangs below is lit from the side: straight down it would be black) */ n = unit(N[0] + way[0] * .4, Math.abs(N[1]) + Math.abs(way[1]) * .4 + .15, N[2] + way[2] * .4);
    const P = g.point([at[0] - s[0], at[1] - s[1], at[2] - s[2]], n, pu, pv, foot, open * .6, .04, beat, .6), Q = g.point([at[0] + s[0], at[1] + s[1], at[2] + s[2]], n, pu, pv, foot, open * .6, .04, beat, .6), T = g.point([at[0] + way[0] * l, at[1] + way[1] * l, at[2] + way[2] * l], n, pu, pv, tip, open, .22, beat, .6); g.tri(P, Q, T);
  }
}
/** One tier: a flat cloud of needles, dome above and level below, with a soft edge. It is dark within and beneath, and light only on its upper tips */
function tier(g: Green, r: Dice, at: V3, wide: number, high: number, full: number): void {
  const n = Math.round(wide * wide * 520 * full);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.2832, rim = i % 4 === 0, /* (a third hang below: he walks under them) */ below = i % 3 === 1, q = rim ? between(r, .84, 1) : Math.sqrt(r()) * .95, lump = 1 + .09 * Math.sin(a * 3 + at[0]) + .06 * Math.sin(a * 5 + at[2]), h = below ? .26 - .22 * q : Math.sqrt(Math.max(0, 1 - q * q)) * .9, N = below ? unit(Math.cos(a) * (.3 + q * .7), -.25 - .4 * (1 - q), Math.sin(a) * (.3 + q * .7)) : unit(Math.cos(a) * q, .3 + h * 1.3, Math.sin(a) * q);
    tuft(g, r, [at[0] + Math.cos(a) * q * wide * .88 * lump, at[1] + (h - .06) * high, at[2] + Math.sin(a) * q * wide * .88 * lump], N, between(r, .1, .15) * (.75 + .3 * wide), below ? .34 + .2 * q : .3 + .55 * h, below ? .45 : .5 + .5 * h, /* (fewer needles are broader ones) */ 1.55 * (.75 + .3 * wide) / Math.sqrt(full));
  }
}
/** a needle pine's clouds: how far up the trunk, which way from its lean (radians), how far out and how wide in heights of the tree */
const STOREYS: readonly (readonly [number, number, number, number])[] = [[.34, .3, .36, .29], [.38, 2.5, .32, .3], [.42, 4.5, .29, .25], [.6, 1.3, .24, .25], [.62, 3.6, .25, .25], [.8, .1, .16, .21], [.82, 2.9, .15, .2], [1, 0, 0, .22]];
/** a pine that has been cut for a hundred years: a bent trunk, bare arms, and a cloud at the end of each */
export function cloudPine(g: Green, s: Shape, seed: number, [x, z]: XZ, y: number, high: number, lean: number, /** soft tiers of needles instead of its leaves: 1 as dense as they are seen from close by, .4 from 15 m on; 0 the leaves */ needles = 0): void {
  const r = dice(seed * 53 + 17), a = lean * Math.PI / 180, tint = PINE[seed % 3]!, out = high * .2, trunk = (t: number): V3 => [x + Math.cos(a) * out * Math.sin(t * 2.6) + Math.sin(a) * out * .45 * Math.sin(t * 6), y + high * .9 * t, z + Math.sin(a) * out * Math.sin(t * 2.6) - Math.cos(a) * out * .45 * Math.sin(t * 6)];
  g.stem(Array.from({ length: 9 }, (_, i) => trunk(i / 8)), high * .04, BARK, { sides: 7, sway: .02 });
  for (let k = 0; k < 5; k++) { const b = k * 1.2566 + a; g.stem([[x, y + .16, z], [x + Math.cos(b) * high * .07, y + .06, z + Math.sin(b) * high * .07], [x + Math.cos(b) * high * .13, y - .03, z + Math.sin(b) * high * .13]], high * .018, BARK, { sides: 5 }); }
  if (needles) { // eight flat clouds in four storeys, the lowest the widest, so that one knows the tree by its outline from the other end of the garden
    for (const [t, turn, far, wide] of STOREYS) {
      const from = trunk(t), b = a + turn, reach = high * far * between(r, .92, 1.08), to: V3 = [from[0] + Math.cos(b) * reach, from[1] + high * .035, from[2] + Math.sin(b) * reach];
      if (far) g.stem([from, [(from[0] + to[0]) / 2, from[1] - high * .012, (from[2] + to[2]) / 2], to], high * .016, BARK, { sides: 5, sway: .1 }); tier(g, r, [to[0], to[1] + .06, to[2]], high * wide * between(r, .94, 1.06), high * (far ? .115 : .145), needles);
    }
    return;
  }
  const arms = high > 3 ? 7 : 5;
  for (let i = 0; i < arms; i++) {
    const t = .34 + .52 * i / (arms - 1), from = trunk(t), b = a + i * 2.4, reach = high * (.36 - .2 * (t - .34) / .52) * between(r, .85, 1.15), to: V3 = [from[0] + Math.cos(b) * reach, from[1] + high * between(r, .02, .07), from[2] + Math.sin(b) * reach];
    g.stem([from, [(from[0] + to[0]) / 2, from[1] - high * .012, (from[2] + to[2]) / 2], to], high * .016, BARK, { sides: 5, sway: .1 }); const w = high * between(r, .17, .22); cushion(g, s, r, [to[0], to[1] + .08, to[2]], w, high * .09, tint);
  }
  const top = trunk(1); cushion(g, s, r, [top[0], top[1] + .05, top[2]], high * .2, high * .12, tint);
}
/** the pinks of a bed: which petal, and its tone */
const PINKS: readonly (readonly ['bract' | 'pale', RGB])[] = [['bract', [1.8, 1.35, .95]], ['pale', [1.5, .72, .85]], ['pale', [1.7, 1.3, 1.3]]];
/** An airy bed of azaleas, `wide` m long and half as deep: pointed leaves in a low heap, and over them single flowers of five petals, each turned its own way. One brushes through it */
export function flowerbed(g: Green, seed: number, [x, z]: XZ, y: number, turn: number, wide: number, high = .56): void {
  const r = dice(seed * 73 + 21), a = wide / 2, b = a * .56, heap = (q: number, k: number): number => high * (1 - q ** 2.2) * (.72 + .28 * Math.sin(k * 3 + seed)) + .04;
  g.at([x, y, z], turn, () => {
    // (dark leaf inside: without it one saw the lawn through the bush, and the blossoms lay on the grass)
    const ROUND = 14, RINGS = 5, [pu, pv] = [.00390625, .9947916666666666], ring = Array.from({ length: RINGS + 1 }, (_, j) => { const q = j / RINGS * .93; return Array.from({ length: ROUND }, (_, i) => { const k = i / ROUND * 6.2832; return g.point([Math.cos(k) * q * a, Math.max(0, heap(q, k) - .09 - (j === RINGS ? .2 : 0)), Math.sin(k) * q * b], unit(Math.cos(k) * q, .7, Math.sin(k) * q), pu, pv, [.13, .26, .07], .6, 0, 0); }); });
    for (let j = 0; j < RINGS; j++) for (let i = 0; i < ROUND; i++) { const k = (i + 1) % ROUND, [p0, p1, q0, q1] = [ring[j]![i]!, ring[j]![k]!, ring[j + 1]![i]!, ring[j + 1]![k]!]; g.tri(p0, p1, q1); g.tri(p0, q1, q0); }
    for (let i = 0, n = Math.round(wide * 160); i < n; i++) { const k = r() * 6.2832, q = Math.sqrt(r()), h = Math.max(.03, heap(q, k) - between(r, -.02, .1)), N = unit(Math.cos(k) * q, .7, Math.sin(k) * q), m = between(r, .65, 1.25); g.leaf({ at: [Math.cos(k) * q * a, h, Math.sin(k) * q * b], long: between(r, .13, .2), kind: 'small', near: 0, yaw: k + between(r, -1.1, 1.1), rise: between(r, .1, 1), droop: between(r, .3, .9), roll: between(r, -.4, .4), fold: .3, wide: .8, tint: [1.05 * m, 1.45 * m, .55 * m], open: .3 + .7 * h / high, sway: .3, beat: r(), out: N, round: .6 }); }
    for (let i = 0, n = Math.round(wide * 32); i < n; i++) {
      const k = r() * 6.2832, q = Math.sqrt(r()) * .97, spin = r() * 6.2832, tilt = between(r, .15, .6), size = between(r, .05, .072), at: V3 = [Math.cos(k) * q * a, heap(q, k) + between(r, .02, .07), Math.sin(k) * q * b], [kind, tone] = PINKS[Math.floor(r() ** 1.3 * 3)]!, m = between(r, .82, 1.15), beat = r(), N = unit(Math.cos(k) * q * tilt * 2, 1, Math.sin(k) * q * tilt * 2);
      for (let j = 0; j < 5; j++) { const w = spin + j * 1.2566; g.leaf({ at, long: size * between(r, .9, 1.1), kind, near: 0, yaw: w, rise: .5 - (Math.cos(w) * N[0] + Math.sin(w) * N[2]) * 1.1, droop: .55, roll: 0, fold: .12, wide: 1.3, tint: [tone[0] * m, tone[1] * m, tone[2] * m], open: 1, sway: .5, beat, out: N, round: .6 }); }
    }
  });
}
/** leaves that have fallen along both edges of a way, thicker in some places than in others: nobody has swept there yet */
export function fallen(g: Green, seed: number, { x0, x1, z0, z1 }: Rect, y: number, count: number): void {
  const r = dice(seed * 71 + 9), tints: readonly RGB[] = [[1.9, .95, .38], [1.6, .7, .28], [2, 1.35, .5], [1.3, .8, .42]];
  for (let i = 0; i < count; i++) { const heap = Math.floor(r() * 9) / 9 + between(r, 0, .07), off = r() ** 2.2 * .75, x = x0 + (x1 - x0) * heap, z = r() < .5 ? z0 + off : z1 - off; g.leaf({ at: [x, y + .008, z], long: between(r, .07, .125), kind: r() < .75 ? 'dry' : 'yellow', near: 0, yaw: r() * 6.28, rise: between(r, .02, .3), droop: between(r, .1, .5), roll: between(r, -.3, .3), fold: .3, tint: tints[i % 4]!, open: .9, sway: 0, beat: r() }); }
}
/** petals blown down from above, lying where they fell: `floor` says how high it is there */
export function petals(g: Green, seed: number, { x0, x1, z0, z1 }: Rect, floor: (x: number, z: number) => number, count: number): void {
  const r = dice(seed * 83 + 7);
  for (let i = 0; i < count; i++) { const x = between(r, x0, x1), z = between(r, z0, z1), [kind, tone] = PINKS[Math.floor(r() * 3)]!, m = between(r, .75, 1.1); g.leaf({ at: [x, floor(x, z) + .012, z], long: between(r, .035, .06), kind, near: 0, yaw: r() * 6.28, rise: between(r, .05, .5), droop: between(r, .2, .8), roll: between(r, -.4, .4), fold: .2, wide: 1.3, tint: [tone[0] * m, tone[1] * m, tone[2] * m], open: .9, sway: 0, beat: r() }); }
}
/** a hedge from one place to another, cut square with its edges a little rounded */
export function hedge(g: Green, s: Shape, seed: number, from: XZ, to: XZ, y: number, half: number, high: number, /** its leaves' tone. In the open, under a bright sky, they need a darker one than between walls */ tint: RGB = [.7, .95, .5], /** how many of its leaves: fewer are larger */ full = 1): void {
  const r = dice(seed * 59 + 5), dx = to[0] - from[0], dz = to[1] - from[1], long = Math.hypot(dx, dz), ux = dx / long, uz = dz / long, turn = Math.atan2(-uz, ux) * 180 / Math.PI;
  s.at([from[0], y, from[1]], turn, () => { s.box([.04, 0, -half + .06], [long - .04, high - .06, half - .06], HEART, { skip: 'y' }); });
  const round = 2 * high + 2 * half, n = Math.round((long * round + 4 * half * high) * 125 * full);
  for (let i = 0; i < n; i++) {
    const end = r() < 4 * half * high / (long * round + 4 * half * high), u = end ? (r() < .5 ? 0 : long) : r() * long, q = r() * round, side = q < high ? -1 : q < high * 2 ? 1 : 0, across = end ? between(r, -half, half) : side ? side * half : between(r, -half, half), up = end ? r() * high : side ? (q % high) : high, N: V3 = end ? [ux * (u ? 1 : -1), .3, uz * (u ? 1 : -1)] : side ? [-uz * side, .3, ux * side] : [0, 1, 0], off = between(r, -.05, .035);
    clipped(g, r, [from[0] + ux * u - uz * across + N[0] * off, y + Math.max(.02, up + N[1] * off + (side || end ? .04 : 0)), from[1] + uz * u + ux * across + N[2] * off], unit(...N), .105 / Math.sqrt(full), tint, side || end ? .45 + .4 * up / high : 1, .12, !!side || end);
  }
}
/** stalks of bamboo over a strip of ground, as dense as a wall: they stand on the shelf below, and only their crowns are seen from the garden */
export function bamboo(g: Green, seed: number, { x0, x1, z0, z1 }: Rect, y: number, high: number, count: number): void {
  const r = dice(seed * 61 + 3), kinds: readonly RGB[] = [[.95, 1.1, .5], [.75, .98, .45], [1.15, 1.12, .5]];
  for (let i = 0; i < count; i++) {
    const x = between(r, x0, x1), z = between(r, z0, z1), h = high * between(r, .72, 1.08), a = r() * 6.28, bow = h * between(r, .05, .16), tint = kinds[i % 3]!, beat = r(), at = (t: number): V3 => [x + Math.cos(a) * bow * t ** 2.6, y + h * t * (1 - .05 * t * t), z + Math.sin(a) * bow * t ** 2.6];
    g.stem([0, .35, .6, .8, .92, 1].map(at), .045, r() < .3 ? [.42, .42, .12] : [.2, .36, .1], { sides: 4, sway: .7, beat });
    // (each leaf hangs on a twig, and each twig on the stalk as it is drawn: loose in the air they looked like birds)
    const NODES = [0, .35, .6, .8, .92, 1], on = (t: number): V3 => { const n = Math.max(1, NODES.findIndex((q) => q >= t)), k = (t - NODES[n - 1]!) / (NODES[n]! - NODES[n - 1]!), p0 = at(NODES[n - 1]!), p1 = at(NODES[n]!); return [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k, p0[2] + (p1[2] - p0[2]) * k]; };
    for (let w = 0; w < 8; w++) {
      const t = Math.min(1, .44 + .56 * ((w + r()) / 8) ** .8), c = on(t), b = r() * 6.28, long = between(r, .35, .75) * (1.25 - t * .5), up = between(r, .1, .45), tip: V3 = [c[0] + Math.cos(b) * long, c[1] + long * up, c[2] + Math.sin(b) * long]; g.leaf({ at: c, long: long * Math.hypot(1, up), kind: 'long', near: 0, yaw: b, rise: Math.atan(up), droop: 0, roll: 1.2, fold: .1, wide: .25, tint: [.3, .5, .15], open: .6, sway: .8, beat });
      for (let k = 0; k < 5; k++) { const e = .35 + .65 * k / 4, m = between(r, .75, 1.25); g.leaf({ at: [c[0] + (tip[0] - c[0]) * e, c[1] + (tip[1] - c[1]) * e, c[2] + (tip[2] - c[2]) * e], long: between(r, .36, .6), kind: 'long', near: 0, yaw: b + (k === 4 ? 0 : k % 2 ? .8 : -.8) + between(r, -.3, .3), rise: between(r, -.5, .2), droop: between(r, .4, 1.1), roll: between(r, -.5, .5), fold: .2, wide: 1.1, tint: [tint[0] * m, tint[1] * m, tint[2] * m], open: .4 + .6 * t, sway: .9, beat }); }
    }
  }
}
/** The blades that stand up out of the turf (turf.ts), one triangle each, more of them at the edges where one sees them from the side. `free` says where none may grow */
export function blades(g: Green, seed: number, lawn: Rect, y: number, free: (x: number, z: number) => boolean = () => true): void {
  const r = dice(seed * 67 + 1), { x0, x1, z0, z1 } = lawn, [pu, pv] = [.00390625, .9947916666666666];
  const blade = (x: number, z: number, h: number): void => { if (!free(x, z)) return; const a = r() * 6.28, w = between(r, .006, .013), c = Math.cos(a) * w, q = Math.sin(a) * w, lean = h * .5, k = between(r, .7, 1.35), tint: RGB = [.15 * k * between(r, .8, 1.5), .31 * k, .055 * k], beat = r(), n: V3 = [Math.cos(a + 1.57) * .3, .95, Math.sin(a + 1.57) * .3];
    const A = g.point([x - c, y, z - q], n, pu, pv, [tint[0] * .55, tint[1] * .55, tint[2] * .55], .6, 0, beat), B = g.point([x + c, y, z + q], n, pu, pv, [tint[0] * .55, tint[1] * .55, tint[2] * .55], .6, 0, beat), C = g.point([x + between(r, -lean, lean), y + h, z + between(r, -lean, lean)], n, pu, pv, tint, 1, .25, beat); g.tri(A, B, C); };
  for (let i = 0, n = Math.round((x1 - x0) * (z1 - z0) * 48); i < n; i++) blade(between(r, x0, x1), between(r, z0, z1), between(r, .03, .06));
  const round = 2 * (x1 - x0 + z1 - z0); for (let i = 0, n = Math.round(round * 70); i < n; i++) { const q = r() * round, w = x1 - x0, d = z1 - z0, off = between(r, 0, .12), [x, z] = q < w ? [x0 + q, z0 + off] : q < 2 * w ? [x0 + q - w, z1 - off] : q < 2 * w + d ? [x0 + off, z0 + q - 2 * w] : [x1 - off, z0 + q - 2 * w - d]; blade(x, z, between(r, .04, .085)); }
}
