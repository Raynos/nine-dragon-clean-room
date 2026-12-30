// What a market street is full of, for a street seen in full sun and from above (row L14g asked for it, L23c): awnings, stalls with
// heaps of goods, crates, baskets, bottles, a loaded cart, bird cages, and plants fit to stand half a metre from the lens.
// Every one takes a seed and `far` (a cheap one of the same size and colour), and stands or hangs at its origin. Fronts face +z.
import { bananas as fingers, fruits, heap, melon, single, type Heaped } from '../green/goods';
import type { Green } from '../green/green';
import * as THREE from 'three/webgpu';
import type { Paint, Shape, V3 } from '../parts/shape';
import { BLUE_RIM, BRASS, CARD, CHINA, DARK, ENAMEL, INOX, PALE, PAPER, PLANK, RUB, STEEL, WOOD, between, bowl, can, dye, dyed, p, painted, pick, plain, plastic, soft, turned, wire, worn, type Dice, type RGB } from './make';
import { tyre } from './more';
import { dice } from '../stand/street';

export interface Set { seed: number; far?: boolean }
/** A plant can be drawn in two calls with the same seed: `stand` its pot, soil and stems, `leaves` its leaves and petals, for a material the
 *  sun shines through. `one`: leaves of one side only, for a material that is seen from both. Without `of` all of it is drawn. */
export interface Plant extends Set { of?: 'stand' | 'leaves'; one?: boolean }
const BAMBOO = dyed([.2, .155, .1], { wet: .1, grime: .9 }), CANE = dyed([.34, .23, .1], { wet: .05, grime: .5 }), CLAY = dyed([.36, .16, .08], { wet: .05, grime: .7 }), SOIL = dyed([.05, .035, .025]);
const flat = (paint: Paint, k: number): Paint => dye(paint, k);
/** A sheet from a rule, seen from both sides, with a colour for every point: cloth that has faded, leaves with veins. */
export function sheetOf(s: Shape, at: (u: number, v: number) => V3, nu: number, nv: number, paint: (u: number, v: number) => Paint, o: { one?: boolean; under?: number; metres?: readonly [number, number] } = {}): void {
  const e = 1e-3, [mu, mv] = o.metres ?? [1, 1], normal = (u: number, v: number): V3 => { const a = at(Math.max(0, u - e), v), b = at(Math.min(1, u + e), v), c = at(u, Math.max(0, v - e)), d = at(u, Math.min(1, v + e)), x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n = [x[1]! * y[2]! - x[2]! * y[1]!, x[2]! * y[0]! - x[0]! * y[2]!, x[0]! * y[1]! - x[1]! * y[0]!], l = Math.hypot(...n) || 1; return [n[0]! / l, n[1]! / l, n[2]! / l]; };
  for (const side of o.one ? [1] : [1, -1]) { const ids: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, n = normal(u, v), c = paint(u, v); ids.push(s.point(at(u, v), side > 0 ? n : [-n[0], -n[1], -n[2]], u * mu, v * mv, side > 0 ? c : flat(c, o.under ?? .7))); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = ids[j * (nu + 1) + i]!, b = a + 1, c = a + nu + 1, d = c + 1; if (side > 0) { s.tri(a, b, d); s.tri(a, d, c); } else { s.tri(a, d, b); s.tri(a, c, d); } } }
}

// ---- awnings
export interface AwningSet extends Set { /** 2 to 4 m */ wide: number; /** 1.5 to 2.5 m from the wall */ out: number; /** how high its upper edge is over the ground, for the poles */ high?: number; /** two colours, or by the seed */ colours?: readonly [RGB, RGB]; edge?: RGB }
const STRIPES: readonly (readonly [RGB, RGB, RGB])[] = [[[.4, .07, .06], [.5, .42, .32], [.05, .2, .17]], [[.07, .27, .27], [.48, .46, .38], [.07, .27, .27]], [[.38, .1, .14], [.42, .24, .22], [.38, .1, .14]], [[.09, .16, .32], [.46, .45, .4], [.09, .16, .32]], [[.12, .24, .11], [.48, .43, .28], [.33, .08, .05]], [[.46, .25, .05], [.5, .44, .3], [.4, .12, .05]]];
/** how the cloth lies. u runs along x, v from the front edge (0) to the wall (1) */
function lie(o: AwningSet): { at(u: number, v: number): V3; drop: number; bays: number } {
  const r = dice(o.seed * 19 + 3), drop = o.out * between(r, .26, .4), bays = Math.max(2, Math.round(o.wide / 1.3)), sag = between(r, .13, .24), lean = between(r, -.07, .07), pocket = Math.floor(r() * bays), deep = between(r, .06, .15), way = r() * 6;
  return { drop, bays, at: (u, v) => { const b = u * bays, in1 = Math.sin((b % 1) * Math.PI), wet = Math.floor(Math.min(b, bays - .001)) === pocket ? deep : 0; return [(u - .5) * o.wide, -(1 - v) * drop + lean * (u - .5) * (1 - v) - (sag + wet) * in1 * Math.sin(Math.min(1, v * 1.1 + .12) * Math.PI) ** .8 + Math.sin(u * 31 + way) * .006 * (1 - v), (1 - v) * o.out - in1 * .03 * (1 - v)]; } };
}
/** The cloth alone, its origin the middle of the upper edge at the wall: a faded, patched, sagging sheet and its hanging edge.
 *  `one` leaves out the under side, for a material that is seen from both. `torn` is the end (0 at -x, 1 at +x) whose front corner has come off its bar and hangs down;
 *  every ninth seed has one, null: none. `close` is for one seen from under 10 m: about four times the triangles (a torn one always is). */
export function awningCloth(s: Shape, o: AwningSet & { one?: boolean; torn?: 0 | 1 | null; close?: boolean }): void {
  const r = dice(o.seed * 7 + 1), { at: whole, bays } = lie(o), [A, B, E] = STRIPES[((o.seed % STRIPES.length) + STRIPES.length) % STRIPES.length]!, [ca, cb] = o.colours ?? [A, B], edge = o.edge ?? E, stripes = Math.max(5, Math.round(o.wide / .24)) | 1, bleach = Array.from({ length: stripes }, () => between(r, .82, 1.15)), seams = r() * 5, cut = r() * 9, worn2 = between(r, .55, 1.1);
  const torn = o.far ? null : o.torn === undefined ? (o.seed % 9 === 0 ? 0 : null) : o.torn, close = !o.far && (o.close ?? torn !== null), nv = o.far ? 2 : close ? 18 : 9, nu = o.far ? 1 : Math.max(1, Math.ceil(bays * 6 / stripes)) * (close ? 2 : 1), tu = Math.min(.4, .72 / o.wide), tv = Math.min(.45, .8 / o.out);
  /** the corner that came off hangs from the line between its two ends, a little curled; everywhere else the cloth lies as it lies */
  const at = (u: number, v: number): V3 => { if (torn === null) return whole(u, v); const e = torn ? 1 - u : u, loose = 1 - e / tu - v / tv; if (loose <= 0) return whole(u, v); const f = e / tu + v / tv || 1e-6, k = loose > .999 ? .5 : e / tu / f, a = whole(torn ? 1 - k * tu : k * tu, (1 - k) * tv), L = loose * .5; return [a[0] + (torn ? 1 : -1) * (L * .14 + Math.sin(k * 9) * .03 * loose), a[1] - L * (1 - .1 * loose), a[2] + L * .1 - Math.sin(loose * 3) * .05 + Math.sin(k * 7 + 1) * .035 * loose]; };
  // the colour that is left: sun and rain have taken most of it in broad patches, and almost all along the ridges between the rafters
  const hue = (i: number, u: number, v: number): RGB => { const c = i % 2 ? cb : ca, broad = .5 + .5 * Math.sin(u * 4.3 + v * 2.1 + seams) * Math.sin(v * 3.7 - u * 1.9 + cut), ridge = Math.abs(Math.cos(u * bays * Math.PI)) ** 6, sun = Math.min(.86, .2 + worn2 * (.62 * broad ** 1.4 + .3 * ridge)), low = Math.max(0, .22 - v) * 1.6, k = bleach[i]! * (1 - low * .6), runs = .82 + .18 * Math.sin(u * 47 + seams * 3) * Math.sin(u * 19 + v * 2), pool = 1 - .34 * Math.max(0, 1 - Math.abs(v - .2) * 5), g = k * .74 * runs * pool; return [(c[0] * (1 - sun) + .4 * sun) * g, (c[1] * (1 - sun) + .33 * sun) * g, (c[2] * (1 - sun) + .26 * sun) * g]; };
  /** dirt: where water stands between the rafters and has left its rim, along the fold over each rafter, and under the wall it hangs on */
  const soil = (u: number, v: number): number => { const b = u * bays, mid = Math.sin((b % 1) * Math.PI), d = Math.hypot((1 - mid) * 1.5, (v - .3) * 2.9) + Math.sin(u * 23 + v * 9 + seams) * .07, pond = Math.max(0, 1 - d) * .42 + Math.max(0, 1 - Math.abs(d - .85) * 7) * .3, fold = Math.max(0, 1 - Math.abs(b - Math.round(b)) * 8) * (.4 + .16 * Math.sin(v * 13 + cut)), wall = Math.max(0, v - .84) * 3.6 * (.8 + .2 * Math.sin(u * 31 + cut)), foot = Math.max(0, .09 - v) * 3; return Math.min(.74, pond + fold + wall + foot); };
  const soiled = (c: RGB, u: number, v: number): RGB => { const k = soil(u, v); return [c[0] * (1 - k) + .125 * k, c[1] * (1 - k) + .1 * k, c[2] * (1 - k) + .07 * k]; };
  const tone = (i: number, u: number, v: number): Paint => dyed(soiled(hue(i, u, v), u, v), { grime: .95, wet: .05 });
  /** the stripes waver: the cloth was sewn from strips and has pulled */
  const pull = (u: number, v: number): number => u + Math.sin(u * Math.PI) * (.012 * Math.sin(v * 5 + u * 11 + seams) + .008 * Math.sin(v * 11 + u * 23 + cut)) / Math.max(1, o.wide / 2.4);
  // one strip for each stripe, so that the edge between two is sharp
  for (let i = 0; i < stripes; i++) sheetOf(s, (u, v) => at(pull((i + u) / stripes, v), v), nu, nv, (u, v) => tone(i, (i + u) / stripes, v), { one: o.one, under: .62, metres: [o.wide / stripes, o.out] });
  const long = between(r, .18, .3), slip = r() * 6, n = o.far ? 6 : Math.round(o.wide * 11), hem = (u: number, v: number): V3 => { const q = at(u, 0), tear = Math.sin(u * 7 + cut) > .93 ? .1 : 0; return [q[0], q[1] - (1 - v) * (long * (1 + .38 * Math.sin(u * o.wide * 1.9 + slip) + .18 * Math.sin(u * o.wide * 4.7 + slip * 2)) - tear), q[2] + .012 + Math.sin(u * o.wide * 9 + cut) * .03 * (1 - v)]; };
  sheetOf(s, hem, n, o.far ? 1 : 2, (u, v) => dyed([edge[0] * (.8 + .3 * v), edge[1] * (.8 + .3 * v), edge[2] * (.8 + .3 * v)] as RGB, { grime: .9 - v * .4, wet: .05 }), { one: o.one, under: .62, metres: [o.wide, long] }); void n;
  if (o.far) return;
  // the front edge is sewn round a cord: a roll 3 cm thick, and the seam above it
  const cols = stripes * nu, W1 = Math.min(cols, close ? 60 : 18), along = Array.from({ length: W1 + 1 }, (_, i) => i / W1), roll = dyed([edge[0] * .62 + .03, edge[1] * .62 + .026, edge[2] * .62 + .02], { grime: 1 });
  s.tube(along.map((u) => { const q = at(u, 0); return [q[0], q[1] + .002, q[2] + .004] as V3; }), .0155, roll, close ? 7 : 4, true);
  sheetOf(s, (u, v) => { const q = at(u, .022 + v * .016); return [q[0], q[1] + .006, q[2] + .003]; }, W1, 1, () => dyed([.1, .075, .055], { grime: 1 }), { one: true });
  if (torn !== null) { // threads: what still holds to the bar, and what has come out of the edge
    const x = torn ? 1 : 0, c = dyed([.34, .29, .2]), hang = (a: V3, L: number, lean: number): void => s.tube([a, [a[0] + lean * .3, a[1] - L * .4, a[2] + .012], [a[0] + lean, a[1] - L, a[2] - .008]], .0028, c, 3); for (let i = 0; i < 6; i++) { const q = whole(torn ? 1 - i * .02 : i * .02, 0); hang([q[0], q[1] - .02, q[2] + .02], between(r, .06, .24), between(r, -.03, .03)); }
    for (let i = 0; i < 8; i++) { const k = (i + r()) / 8, q = at(x, k * tv); hang(q, between(r, .04, .13), between(r, -.02, .02)); } }
  // patches, sewn on with thick thread: cut from an old awning like this one, so they have its stripes, but never quite in line. They lie
  // on the very faces of the cloth, so that no corner stands off it
  const on = (u: number, v: number): V3 => { const a = Math.min(cols - 1, Math.floor(u * cols)), b = Math.min(nv - 1, Math.floor(v * nv)), f = u * cols - a, g = v * nv - b, q = [[a, b], [a + 1, b], [a, b + 1], [a + 1, b + 1]].map(([x, y]) => at(pull(x! / cols, y! / nv), y! / nv)), k = [(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g]; return [0, 1, 2].map((n) => q.reduce((m, p2, x) => m + p2[n]! * k[x]!, 0)) as unknown as V3; };
  for (let i = 0, m = 2 + Math.floor(r() * 2.6); i < m; i++) { const w = between(r, .13, .25) / o.wide, h = between(r, .11, .22) / o.out, u0 = torn === null ? between(r, .04, .94 - w) : torn ? between(r, .04, .55 - w) : between(r, .45, .94 - w), v0 = between(r, .1, .92 - h), k = between(r, .8, 1.1), off = between(r, .25, .75), skew = between(r, -.12, .12), spot = (u: number, v: number): V3 => on(Math.max(0, Math.min(1, u0 + u * w + (v - .5) * skew * w)), Math.max(0, Math.min(1, v0 + v * h + (u - .5) * skew * h)));
    sheetOf(s, (u, v) => { const q = spot(u, v); return [q[0], q[1] + .006, q[2] + .003]; }, 8, 5, (u, v) => { const U = u0 + u * w, V = v0 + v * h, c = soiled(hue(Math.max(0, Math.min(stripes - 1, Math.floor(U * stripes + off))), U, V), U, V), rim = Math.min(u, 1 - u, v, 1 - v) < .07 ? .72 : 1; return dyed([c[0] * k * rim, c[1] * k * rim, c[2] * k * rim], { grime: .95, wet: .05 }); }, { one: true, metres: [w * o.wide, h * o.out] });
    // the stitches: over the patch's edge and into the cloth, no two as long
    const thread = dyed([.42, .38, .3], { grime: .6 }), stitch = (a: V3, b: V3): void => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, side: V3 = [d[2]! / l * .0024, 0, -d[0]! / l * .0024], up = (q: V3, e: number): V3 => [q[0] + side[0] * e, q[1] + .0095, q[2] + side[2] * e + .003]; s.quad(up(a, 1), up(b, 1), up(b, -1), up(a, -1), thread); };
    for (const [size, line] of [[w * o.wide, (t: number, e: number): V3 => spot(t, .06 - e)], [w * o.wide, (t: number, e: number): V3 => spot(t, .94 + e)], [h * o.out, (t: number, e: number): V3 => spot(.06 - e, t)], [h * o.out, (t: number, e: number): V3 => spot(.94 + e, t)]] as const) { const n2 = Math.max(4, Math.round(size / .022)); for (let j = 0; j < n2; j++) { const t = (j + between(r, .3, .7)) / n2; stitch(line(t, -.02), line(t + between(r, -.02, .02), between(r, .1, .16))); } } }
}
/** What it hangs on: a pipe along the wall, rafters, a front bar and two or three poles down to the ground, bamboo or pipe, with ropes. */
export function awningPoles(s: Shape, o: AwningSet): void {
  const r = dice(o.seed * 11 + 5), { at, bays } = lie(o), high = o.high ?? 2.8, cane = r() < .6, c = cane ? BAMBOO : p('metal-flaking', [1.2, 1, .85], { grime: .8 }), q = cane ? .03 : .022, sides = o.far ? 3 : 7, W = o.wide / 2, under = (u: number, v: number): V3 => { const a = at(u, v); return [a[0], a[1] - q - .012, a[2] - (v < .01 ? .02 : 0)]; };
  const pole = (a: V3, b: V3, t = q): void => { s.tube([a, b], t, c, sides, true); if (cane && !o.far) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.floor(L / .42); for (let i = 1; i < n; i++) { const f = i / n, m = (g: number): V3 => [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g, a[2] + (b[2] - a[2]) * g]; s.tube([m(f - .008 / L), m(f + .008 / L)], t * 1.16, flat(c, .3), 7); } } };
  const front0 = under(0, 0), front1 = under(1, 0); pole([front0[0] - .1, front0[1], front0[2]], [front1[0] + .1, front1[1], front1[2]]); pole([-W - .04, -q - .01, .05], [W + .04, -q - .01, .05]);
  for (let i = 0; i <= bays; i++) { const u = i / bays, a = under(u, 0), b = under(u, 1), low = i && i < bays ? .075 : 0; pole([a[0], a[1] - low * .4, a[2]], [b[0], b[1] - low, .03], q * .72); }
  const legs = o.wide > 3.1 ? [0, .5, 1] : [0, 1]; for (const u of legs) { const a = under(u, 0), x = a[0] * .985 + between(r, -.05, .05); pole([x, -high, a[2] - .03 + between(r, -.04, .04)], [a[0] * .985, a[1] + (cane ? between(r, .06, .2) : .01), a[2] - .03]); if (o.far) continue; for (let k = 0; k < 3; k++) s.tube(Array.from({ length: 7 }, (_, j) => { const g = j / 6 * 6.283; return [a[0] * .985 + Math.cos(g) * q * 1.55, a[1] + (k - 1) * .013, a[2] - .03 + Math.sin(g) * q * 1.55] as V3; }), .007, dyed([.4, .32, .2]), 4); s.box([x - .11, -high, a[2] - .14], [x + .11, -high + .14, a[2] + .08], dyed([.3, .29, .27]), { bevel: .02, skip: 'y' }); }
  if (!o.far) { const a = under(.04, 0); wire(s, a, [a[0] - .1, -high + 1.1, .04], .04, .006, dyed([.4, .32, .2])); }
}

// ---- goods
const fruit = (s: Shape, at: V3, q: number, c: Paint, fine = 7): void => turned(s, [at[0], at[1], at[2]], [[q * .97, -q * .25], [q * .8, q * .55], [0, q * .97]], c, fine); // (its under side never shows in a heap)
function melonOf(s: Shape, at: V3, q: number, turn: number, r: Dice): void { const light: RGB = [.16, .28, .08], dark: RGB = [.025, .09, .025], k = between(r, .85, 1.15); s.at(at, turn, () => sheetOf(s, (u, v) => { const a = -u * 6.2832, b = (v - .5) * 3.1; return [Math.sin(b) * q * 1.2, q + Math.cos(b) * Math.cos(a) * q, Math.cos(b) * Math.sin(a) * q]; }, 12, 5, (u) => plain((Math.round(u * 12) % 2 ? dark : light).map((v) => v * k) as unknown as RGB, { wet: .5 }), { one: true })); }
function bunch(s: Shape, at: V3, turn: number, size: number, r: Dice, far?: boolean): void { const g: RGB = pick(r, [[.05, .17, .03], [.09, .23, .04], [.035, .12, .035]] as RGB[]); s.at(at, turn, () => { if (!far) s.tube([[-size * .38, size * .09, 0], [size * .1, size * .09, 0]], size * .085, plain([.46, .5, .3], { wet: .4 }), 5, true); for (let i = 0; i < (far ? 3 : 5); i++) { const a = (i / (far ? 2 : 4) - .5) * 1.5, L = size * between(r, .6, 1), w = size * .42, up = between(r, .1, .35) * size; sheetOf(s, (u, v) => { const x = u * L, q = (v - .5) * w * Math.sin(Math.min(1, u * .85 + .15) * Math.PI) ** .7; return [x * Math.cos(a) - q * Math.sin(a) - size * .15, .03 + Math.sin(u * 2.2) * up + Math.abs(v - .5) * size * .1, x * Math.sin(a) + q * Math.cos(a)]; }, far ? 1 : 2, far ? 1 : 2, (u, v) => plain([g[0] * (1.1 - u * .4) + (v === .5 ? .04 : 0), g[1] * (1.15 - u * .3) + (v === .5 ? .06 : 0), g[2]], { wet: .35 }), {}); } }); }
/** One dried fish that hangs by its tail or its gills from y. */
function driedFish(s: Shape, x: number, y: number, z: number, L: number, turn: number, r: Dice, far?: boolean): void { const c: RGB = pick(r, [[.42, .33, .19], [.46, .4, .28], [.34, .24, .12]] as RGB[]); s.at([x, y, z], turn, () => { sheetOf(s, (u, v) => { const w = u < .82 ? Math.sin(Math.min(1, u * 1.12 + .03) * Math.PI) ** .7 * L * .15 + L * .012 : L * .012 + (u - .82) * L * .75; return [(v - .5) * w * 2, -(1 - u) * L, Math.sin(v * Math.PI) * L * .035 * (u < .8 ? 1 : .2)]; }, far ? 3 : 7, far ? 1 : 2, (u, v) => plain([c[0] * (.75 + Math.sin(v * 3.14) * .4), c[1] * (.75 + Math.sin(v * 3.14) * .4), c[2] * (.8 + u * .3)], { wet: .45, metal: .15 }), { under: .8 }); if (!far) { s.box([-L * .05, -L * .92, L * .03], [-L * .02, -L * .89, L * .037], DARK); s.tube([[0, -.02, 0], [0, .05, 0]], .003, dyed([.4, .32, .2]), 3); } }); }
/** strings of dried fish on a bar along x, `wide` long, hung at the origin */
export function fishStrings(s: Shape, o: Set & { wide: number }): void { const r = dice(o.seed * 5 + 2); s.tube([[-o.wide / 2, 0, 0], [o.wide / 2, 0, 0]], .014, BAMBOO, o.far ? 3 : 6, true); for (let x = -o.wide / 2 + .1; x < o.wide / 2 - .06; x += between(r, .1, .17) * (o.far ? 1.8 : 1)) { const big = between(r, .24, .5); driedFish(s, x, -.05, between(r, -.03, .03), big, between(r, -30, 30), r, o.far); if (!o.far && r() < .35) driedFish(s, x + .03, -.05 - big * .8, .02, big * .8, between(r, -40, 40), r); } }
export type Goods = 'oranges' | 'melons' | 'greens' | 'tomatoes' | 'bowls' | 'garlic' | 'mangoes' | /** (these two only as painted heaps) */ 'limes' | 'fish';
/** A heap of goods on a tray or in a basket of w by d, its foot at the origin. */
export function heapOf(s: Shape, of: Goods, o: Set & { wide: number; deep: number }): void {
  const r = dice(o.seed * 3 + 8), W = o.wide / 2, D = o.deep / 2, shade = (c: RGB, k = between(r, .8, 1.15)): Paint => plain([c[0] * k, c[1] * k * between(r, .92, 1.08), c[2] * k], { wet: .35 });
  const heap = (q: number, c: readonly RGB[], high: number): void => { if (o.far) return s.box([-W * .9, 0, -D * .9], [W * .9, q * (1 + high * .7), D * .9], shade(c[0]!), { bevel: q * .8, skip: 'y' }); // only what shows: each layer is a ring of fruit round the one above
    for (let k = 0; k < high; k++) { const w = W - q * (1 + k * .95), d = D - q * (1 + k * .95); if (w < 0 || d < 0) break; const nx = Math.max(1, Math.round(w * 2 / (q * 1.95)) + 1), nz = Math.max(1, Math.round(d * 2 / (q * 1.85)) + 1); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (k < high - 1 && i > 0 && j > 0 && i < nx - 1 && j < nz - 1) continue; if (k === high - 1 && r() < .22) continue; fruit(s, [nx > 1 ? -w + 2 * w * i / (nx - 1) : 0, q * (.85 + k * 1.45) + r() * q * .12, nz > 1 ? -d + 2 * d * j / (nz - 1) : 0], q * between(r, .93, 1.05), shade(pick(r, c))); } } };
  if (of === 'oranges') heap(.046, [[.72, .27, .015], [.75, .32, .02], [.68, .22, .01]], 4); else if (of === 'tomatoes') heap(.042, [[.6, .055, .02], [.62, .1, .02], [.55, .2, .03]], 3); else if (of === 'mangoes') heap(.05, [[.65, .36, .04], [.55, .4, .05], [.6, .22, .04]], 3); else if (of === 'garlic') heap(.038, [[.55, .5, .42], [.5, .43, .36]], 3);
  else if (of === 'melons') { if (o.far) return s.box([-W * .9, 0, -D * .9], [W * .9, .3, D * .9], plain([.06, .15, .04], { wet: .4 }), { bevel: .12, skip: 'y' }); const q = .115; for (let k = 0; k < 2; k++) { const nx = Math.max(1, Math.round((W * 2 - k * .2) / .25)), nz = Math.max(1, Math.floor((D * 2 - k * .2) / .24)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (!k || r() < .8) melonOf(s, [(i - (nx - 1) / 2) * .27, k * .17, (j - (nz - 1) / 2) * .24], q * between(r, .9, 1.08), r() * 360, r); } }
  else if (of === 'greens') { const n = Math.round(o.wide * o.deep * (o.far ? 14 : 44)); for (let i = 0; i < n; i++) bunch(s, [between(r, -W + .1, W - .1), .01 + (i / n) * .13, between(r, -D + .08, D - .08)], between(r, 40, 130), between(r, .15, .22), r, o.far); }
  else { const n = Math.floor(o.wide / .19), m = Math.max(1, Math.floor(o.deep / .19)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const up = 1 + Math.floor(r() * 5), x = (i - (n - 1) / 2) * .19, z = (j - (m - 1) / 2) * .19, q = between(r, .072, .088), c = pick(r, [ENAMEL, ENAMEL, CHINA, plain([.05, .2, .24], { wet: .9 })]); if (o.far) { can(s, [x, 0, z], q, .05 + up * .022, c, 6); continue; } for (let k = 0; k < up; k++) { if (k === up - 1) bowl(s, [x, k * .024, z], q, .062, c, ENAMEL, 13); else turned(s, [x, k * .024, z], k ? [[q * .9, .036], [q, .062]] : [[q * .45, 0], [q * .85, .034], [q, .062]], c, 13); turned(s, [x, k * .024 + .057, z], k === up - 1 ? [[q * 1.005, 0], [q * 1.02, .005], [q * .95, .007]] : [[q * 1.005, 0], [q * 1.02, .005]], BLUE_RIM, 13); } /* (of a stack one sees the top bowl and the edges of the others) */ } }
}
/** A clipped card on a bamboo stick, pushed into one side of the tray.
 * Widening the array of trays leaves these names on their own goods. */
function price(s: Shape, goods: Goods, seed: number, i: number, w: number, depth: number): void {
  const r = dice(seed * 123 + i * 47 + 81);
  if ((i + seed) % 4 === 0 || goods === 'fish' || goods === 'limes') return;
  const wide = between(r, .169, .216), tall = wide * 84 / 118;
  const x = (r() > .4 ? 1 : -1) * w * between(r, .09, .24);
  const y = between(r, .28, .39), z = depth * .5 - between(r, .038, .119);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(
    between(r, -.32, -.08), between(r, -.21, .18), between(r, -.13, .12)));
  s.tube([[x + between(r, -.038, .038), .04, z], [x, y, z]], .005, PALE, 4);
  s.at([x, y, z], 0, () => {
    s.box([-.006, -.035, -.005], [.006, tall * .48, .005], PALE);
    s.box([-wide * .5, -tall * .5, .005], [wide * .5, tall * .5, .008], CARD, { skip: 'Z' });
    s.board({ id: 'tray-' + goods, at: [-wide * .5, -tall * .5, .008], wide, tall, glow: 0 });
    s.box([-.006, tall * .36, .008], [.006, tall * .46, .011], BRASS, { skip: 'z' });
  }, q);
}

/** A wet table skirt, nailed into the board at three or four places. Folds run
 * diagonally out of the nails and the corner by the crate is hitched up. */
function apron(s: Shape, seed: number, w: number, d: number, h: number, colour: RGB, close: boolean): void {
  const r = dice(seed * 19 + 41), bays = w > 1.2 && r() > .35 ? 3 : 2;
  const phase = r() * 6.28, lean = between(r, -.08, .08), tug = between(r, .13, .25);
  const dyeLot = dyed(colour), wear = r() * 5, left = r() < .5;
  const drape = (u: number, v: number): V3 => {
    const down = 1 - (.13 * v + .87 * v * v);
    const pin = u * bays, edge = left ? u : 1 - u;
    const loose = Math.sin(pin * Math.PI) ** 2;
    const raised = tug * Math.max(0, 1 - edge * (5 - down)) ** 1.5;
    const drop = .57 + lean * (u - .5) + Math.sin(13 * u + phase) * .017 - raised;
    const fold = pin * Math.PI * 3 + down * Math.cos(pin * 5 + phase);
    const x = (u - .5) * (2 * w - .056) + down * (.018 * Math.sin(fold) + raised * (left ? 1 : -1) * .37);
    const y = h - .008 - down * drop - loose * (.043 + .031 * down);
    const z = d + .002 + loose * .014 + down * (.024 * Math.sin(fold) + .015 * Math.cos(39 * u + phase) + .017);
    return [x, y, z];
  };
  sheetOf(s, drape, close ? 24 : (bays === 3 ? 18 : 16), close ? 4 : 3, (u, v) => {
    const fade = .5 + .5 * Math.sin(8 * u + wear + v * 2) * Math.cos(21 * u - v * 4);
    const hem = v === 0, soil = hem ? .52 + .24 * fade : 1;
    const sun = (v === 1 ? .7 : 1) * (.84 + .42 * fade) * soil;
    return dye({ ...dyeLot, grime: .9 - .55 * v, wet: hem ? .7 : .24 },
      [sun * 1.1, sun, sun * (hem ? .72 : .94)]);
  }, { metres: [w * 2, h] });
  for (let i = 0; i <= bays; i++) {
    const [x, y] = drape(i / bays, 1);
    s.box([x - .012, y - .019, d], [x + .012, y + .002, d + .009], BRASS, { skip: 'z' });
  }
}

/** what lies in a painted heap (src/look/green/goods.ts) */
const HEAPS: Partial<Record<Goods, Heaped>> = { oranges: 'oranges', tomatoes: 'tomatoes', mangoes: 'mangoes', greens: 'greens', garlic: 'garlic', limes: 'limes', fish: 'fish' };
/** With `c`, its fruit, leaves and fish go there as painted heaps, at the same place as the table in `s`: c.at(where, turn, () => s.at(where, turn, () => stall(s, o, c))).
 *  A stall: a plank table with a cloth or boards before it, trays that slope to the buyer, and heaps of goods in them. */
export function stall(s: Shape, o: Set & { wide?: number; deep?: number; goods?: readonly Goods[]; priced?: boolean; /** the table alone, for goods that somebody else lays on it: its top is .74 m high */ bare?: boolean; /** a bar over it with fish or bananas, from this height */ bar?: number; /** for painted heaps: 2 at a hand's reach, 1 if left out, 0 from 15 m */ near?: Near; /** true for one tray, 'front' for the first row, 'whole' for both rows */ pieces?: boolean | 'front' | 'whole' }, c?: Green): void {
  const r = dice(o.seed * 23 + 4), w = (o.wide ?? 2.2) / 2, d = (o.deep ?? 1) / 2, h = .74, n = Math.max(2, Math.round(w * 2 / .62)), all: Goods[] = ['oranges', 'melons', 'greens', 'tomatoes', 'mangoes', 'garlic', 'bowls'];
  for (let i = 0; i < 4; i++) s.box([-w, h - .035, -d + i * d / 2 + .004], [w, h, -d + (i + 1) * d / 2 - .004], flat(PLANK, between(r, .9, 1.4)), { skip: o.far ? 'yxX' : '' }); for (const x of [-w + .05, w - .11]) for (const z of [-d + .04, d - .1]) s.box([x, 0, z], [x + .06, h - .035, z + .06], PLANK, { skip: 'yY' });
  if (r() < .6) {
    const c = pick(r, [[.08, .24, .22], [.36, .08, .06], [.4, .34, .22], [.1, .16, .3]] as RGB[]);
    if (o.priced && !o.far) apron(s, o.seed, w, d, h, c, !!o.pieces);
    else sheetOf(s, (u, v) => [(u - .5) * w * 2, h - .01 - (1 - v) * (h - .12), d + .012 + Math.sin(u * w * 17) * .018 * (1 - v)], o.far ? 2 : Math.round(w * 16), 2, (_, v) => dyed([c[0] * (.7 + v * .35), c[1] * (.7 + v * .35), c[2] * (.7 + v * .35)], { grime: 1 - v * .5 }), {});
  } else for (let i = 0; i < 3; i++) s.box([-w + .02, .14 + i * .19, d - .035], [w - .02, .31 + i * .19, d - .012], flat(PLANK, between(r, .8, 1.3)));
  if (o.bare) return;
  const what = (i: number): Goods => o.goods?.[i % o.goods.length] ?? all[(o.seed * 3 + i * 2) % all.length]!, loose = o.pieces !== true ? -1 : Array.from({ length: n }, (_, i) => i).filter((i) => { const kind = HEAPS[what(i)]; return !!kind && single(kind); }).sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2))[0];
  for (let i = 0; i < n; i++) { const W = w * 2 / n, x = -w + W * (i + .5), g = what(i), tray = d * 2 - .08, sloped = g !== 'melons' && g !== 'bowls', near: Near = o.near ?? (o.far ? 0 : 1); if (c && g !== 'bowls') c.at([x, h, 0], 0, () => heaped(c, g, { seed: o.seed * 7 + i, near, wide: W - .07, deep: tray, sloped, pieces: o.pieces === true ? i === loose : o.pieces, priced: o.priced })); s.at([x, h, 0], 0, () => { const lift = sloped ? .13 : .015, b = flat(PALE, between(r, .75, 1.15)); if (sloped) { s.quad([-W / 2 + .02, .03, tray / 2], [W / 2 - .02, .03, tray / 2], [W / 2 - .02, lift + .03, -tray / 2], [-W / 2 + .02, lift + .03, -tray / 2], b); for (const e of [-1, 1]) s.box([e * (W / 2 - .02) - .01, 0, -tray / 2], [e * (W / 2 - .02) + .01, .13, tray / 2], b); s.box([-W / 2 + .02, 0, tray / 2 - .01], [W / 2 - .02, .1, tray / 2 + .012], b); }
      if (!c || g === 'bowls') for (const k of sloped ? [0, 1] : [0]) s.at([0, sloped ? .035 + lift * (k ? .24 : .74) : .005, sloped ? (k ? 1 : -1) * tray / 4 : 0], 0, () => heapOf(s, g, { seed: o.seed * 7 + i * 2 + k, far: o.far, wide: W - .07, deep: sloped ? tray / 2 - .02 : tray }));
      if (c && g === 'greens' && o.pieces === 'whole' && !o.far) {
        const herbs = dice(o.seed * 51 + i);
        for (const row of [-1, 1]) for (const side of [-1, 0, 1]) {
          const z = row * tray / 4 + between(herbs, 0, .05);
          const depth = .202 - z * .18 - Math.abs(side) * .042;
          bunch(s, [side * .129, depth, z], between(herbs, 58, 117), between(herbs, .16, .233), herbs);
        }
      }
      if (!o.far && o.priced) price(s, g, o.seed, i, W, tray);
      else if (!o.far) { s.tube([[W * .3, .1, tray / 2 - .06], [W * .3, .42, tray / 2 - .07]], .005, PALE, 3); s.box([W * .3 - .09, .3, tray / 2 - .06], [W * .3 + .09, .43, tray / 2 - .055], CARD); s.box([W * .3 - .05, .335, tray / 2 - .055], [W * .3 + .04, .35, tray / 2 - .054], DARK, { skip: 'z' }); s.box([W * .3 - .03, .37, tray / 2 - .055], [W * .3 + .06, .385, tray / 2 - .054], DARK, { skip: 'z' }); } }); }
  if (o.bar) { s.at([w * .1, o.bar, d * .35], 0, () => fishStrings(s, { seed: o.seed, far: o.far, wide: w * 1.15 })); if (c) c.at([-w * .72, o.bar, d * .4], 0, () => fingers(c, { seed: o.seed, near: o.near ?? (o.far ? 0 : 1) })); else s.at([-w * .72, o.bar, d * .4], 0, () => bananas(s, o)); }
  if (!o.far) { s.tube([[w - .25, h, -d + .15], [w - .25, h + .32, -d + .15]], .012, INOX, 6); turned(s, [w - .25, h + .3, -d + .15], [[.02, 0], [.12, .03], [.125, .045], [.02, .03]], BRASS, 14); s.box([w - .32, h, -d + .08], [w - .18, h + .06, -d + .22], painted([.3, .06, .04]), { bevel: .01 }); }
}
/** a tray of painted goods: on a board that slopes to the buyer, or melons with leaves and limes round them on a flat one */
function heaped(c: Green, g: Goods, o: { seed: number; near: Near; wide: number; deep: number; sloped: boolean; pieces?: boolean | 'front' | 'whole'; priced?: boolean }): void {
  const r = dice(o.seed * 5 + 1), { wide, deep, near } = o;
  if (g === 'melons') { const n = Math.max(1, Math.floor(wide / .36)); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) c.at([(i - (n - 1) / 2) * wide / n + between(r, -.02, .02), .015, -deep * .3 + j * .27], between(r, -35, 35), () => melon(c, { seed: o.seed * 9 + i * 2 + j, long: between(r, .3, .38), near })); if (n > 1) c.at([between(r, -.06, .06), .17, -deep * .16], between(r, 50, 120), () => melon(c, { seed: o.seed + 77, long: .32, near })); c.at([0, .01, deep * .34], 0, () => heap(c, r() < .5 ? 'limes' : 'greens', { seed: o.seed, wide, deep: deep * .3, near, high: .07 })); return; }
  const kind = HEAPS[g]!;
  for (const k of [0, 1]) c.at([0, .035 + .13 * (k ? .24 : .74), (k ? 1 : -1) * deep / 4], 0, () => {
    const q = { seed: o.seed * 2 + k, wide, deep: deep / 2 + .03, near, high: (kind === 'fish' ? .04 : .1) + (k ? 0 : .03) };
    if (near && single(kind) && (o.pieces === 'whole' || (k && o.pieces))) {
      fruits(c, kind, { ...q, deep: deep / 2, near: o.pieces === 'front' ? 1 : 2,
        high: k ? .06 : .09, slope: .13 / deep, closed: typeof o.pieces === 'string' });
      return;
    }
    // Save the fine grid on the sheltered back row of a back-to-back pair.
    if (o.priced && !o.pieces && !k) q.near = 0;
    heap(c, kind, q);
  });
}
/** a hand of bananas on a hook */
export function bananas(s: Shape, o: Set): void { const r = dice(o.seed + 66); wire(s, [0, 0, 0], [0, -.16, 0], 0, .004); for (let k = 0; k < (o.far ? 1 : 3); k++) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + k * .4, y = -.17 - k * .09, L = between(r, .85, 1.1), q = (t: number): V3 => [Math.cos(a) * (.02 + Math.sin(t * 2.2) * .085) * L, y - t * .17 * L, Math.sin(a) * (.02 + Math.sin(t * 2.2) * .085) * L]; s.tube(o.far ? [q(0), q(1)] : [q(0), q(.3), q(.65), q(1)], .018, plain([.6, between(r, .38, .46), .03], { wet: .3 }), o.far ? 3 : 5, true); } }

// ---- what stands about
/** A railing between concrete posts along x, from -long / 2 to long / 2, 1.1 m high: the edge of the street. */
export function cliffRail(s: Shape, o: Set & { long: number; high?: number }): void {
  const r = dice(o.seed * 13 + 7), h = o.high ?? 1.1, n = Math.max(1, Math.round(o.long / 2.5)), W = o.long / n, c = p('metal-flaking', [1.25, 1.05, .95], { grime: .7 }), cast = p('concrete-stained', [1.35, 1.32, 1.22], { wet: .05, grime: .9 }), odd = Math.floor(r() * n); s.box([-o.long / 2, 0, -.13], [o.long / 2, .14, .13], cast, { bevel: o.far ? 0 : .02, skip: 'y' });
  for (let i = 0; i <= n; i++) { const x = -o.long / 2 + i * W, t = between(r, -.012, .012); s.box([x - .125, .1, -.125 + t], [x + .125, h + .08, .125 + t], flat(cast, between(r, .85, 1.12)), { bevel: o.far ? 0 : .02, skip: 'y' }); if (!o.far) { s.box([x - .15, h + .06, -.15 + t], [x + .15, h + .13, .15 + t], cast, { bevel: .022 }); if (r() < .4) s.box([x - .1, between(r, .3, .7), .126 + t], [x + .06, .95, .13 + t], p('concrete-plain', [1.5, 1.45, 1.35], { grime: .2 }), { bevel: .002 }); } }
  for (let i = 0; i < n; i++) { const a = -o.long / 2 + i * W + .12, b = a + W - .24; for (const [y, q] of [[h - .06, .027], [.27, .02]] as const) s.tube([[a, y, 0], [b, y, 0]], q, y > .5 ? dye(RUB, 1.05) : c, o.far ? 3 : 8); if (o.far) { for (let k = 1; k < 6; k++) { const x = a + (b - a) * k / 6; s.tube([[x, .27, 0], [x, h - .06, 0]], .016, c, 3); } continue; } const m = Math.round((b - a) / .16); for (let k = 1; k < m; k++) { const x = a + (b - a) * k / m, bent = i === odd && k === 3 ? .09 : 0; if (i === odd && k === 5) continue; s.tube(bent ? [[x, .27, 0], [x + .02, .62, bent], [x, h - .06, 0]] : [[x, .27, 0], [x, h - .06, 0]], .009, c, 5); } if (i === odd) for (const y of [.5, .8]) wire(s, [a + (b - a) * 3.4 / m, y, .01], [a + (b - a) * 6.4 / m, y + .03, .01], .02, .006, dyed([.4, .32, .2])); } // one bar bent, one gone and tied over with rope
}
export const BOTTLE: Record<'orange' | 'blue', RGB> = { orange: [.42, .1, .02], blue: [.05, .2, .33] };
export function gasBottle(s: Shape, o: Set & { colour?: 'orange' | 'blue' }): void {
  const r = dice(o.seed + 50), c = dyed(BOTTLE[o.colour ?? (o.seed % 2 ? 'orange' : 'blue')], { wet: .3, grime: .8 }), h = between(r, .5, .58), n = o.far ? 6 : 18; turned(s, [0, 0, 0], o.far ? [[.15, 0], [.16, h], [.07, h + .12]] : [[.13, 0], [.135, .05], [.12, .055], [.155, .1], [.162, .16], [.162, h * .52], [.166, h * .53], [.162, h * .54], [.162, h - .05], [.14, h + .02], [.08, h + .065], [.035, h + .075]], c, n); if (o.far) return;
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + r() * 2; s.tube([[Math.cos(a) * .1, h + .04, Math.sin(a) * .1], [Math.cos(a) * .1, h + .17, Math.sin(a) * .1]], .012, c, 5); } s.tube(Array.from({ length: 15 }, (_, i) => [Math.cos(i / 14 * 6.283) * .1, h + .175, Math.sin(i / 14 * 6.283) * .1] as V3), .013, dye(c, 1.3), 6); s.tube([[0, h + .07, 0], [0, h + .13, 0]], .022, BRASS, 8, true); s.tube([[0, h + .11, 0], [.05, h + .11, .02]], .012, BRASS, 6, true); s.box([-.05, h * .6, .155], [.05, h * .76, .166], PAPER, { skip: 'z' });
}
export const CRATE: Record<'red' | 'yellow' | 'blue', RGB> = { red: [.52, .035, .03], yellow: [.62, .37, .02], blue: [.03, .16, .42] };
/** A plastic crate, .5 x .36 m and .29 high, its foot at the origin; they stack at .28. */
export function plasticCrate(s: Shape, o: Set & { colour?: keyof typeof CRATE; full?: Goods }): void {
  const r = dice(o.seed + 90), c = plastic(CRATE[o.colour ?? pick(r, ['red', 'yellow', 'blue'] as const)]), W = .25, D = .18, H = .29, d2 = flat(c, .8); if (o.far) { s.box([-W, 0, -D], [W, H, D], flat(c, .75), { skip: 'y' }); if (o.full) s.box([-W * .9, H, -D * .9], [W * .9, H + .05, D * .9], o.full === 'oranges' ? plain([.72, .27, .015]) : plain([.06, .17, .04]), { skip: 'y' }); return; }
  s.box([-W + .012, .012, -D + .012], [W - .012, .024, D - .012], d2); for (const e of [-1, 1]) for (const [y0, y1] of [[0, .035], [.1, .118], [.17, .188], [.245, H]] as const) { s.box([-W, y0, e * D - (e > 0 ? .012 : 0)], [W, y1, e * D + (e > 0 ? 0 : .012)], c); s.box([e * W - (e > 0 ? .012 : 0), y0, -D + .012], [e * W + (e > 0 ? 0 : .012), y1, D - .012], c); }
  for (const e of [-1, 1]) { for (let i = 0; i <= 8; i++) { const x = -W + .008 + i * (W * 2 - .016) / 8, t = i % 8 ? .006 : .012; s.box([x - t, .03, e * (D - .005) - .005], [x + t, .25, e * (D - .005) + .005], d2, { skip: 'yY' }); } for (let i = 1; i < 6; i++) { const z = -D + i * D * 2 / 6; if (i !== 3) s.box([e * (W - .005) - .005, .03, z - .006], [e * (W - .005) + .005, .25, z + .006], d2, { skip: 'yY' }); } }
  if (o.full) s.at([0, .15, 0], 0, () => heapOf(s, o.full!, { seed: o.seed, wide: W * 2 - .04, deep: D * 2 - .04 }));
}
/** A woven basket, round, its foot at the origin. `size` is its width; `tall` ones carry vegetables to market. */
export function basket(s: Shape, o: Set & { size?: number; tall?: number; full?: Goods | 'lid'; near?: Near }, c?: Green): void {
  const r = dice(o.seed + 130), q = (o.size ?? between(r, .4, .52)) / 2, h = o.tall ?? between(r, .3, .55), k = between(r, .8, 1.2), n = o.far ? 7 : 18, m = o.far ? 1 : Math.round(h / .05), swell = (v: number): number => q * (.78 + .22 * Math.sin(Math.min(1, v * .75 + .15) * 3.14 * .62)); if (!o.far) turned(s, [0, .012, 0], [[q * .75, 0], [0, 0]], flat(CANE, .5), 12);
  sheetOf(s, (u, v) => { const i = Math.round(u * n), j = Math.round(v * m), a = -u * 6.2832, R = swell(v) + (o.far ? 0 : (i + j) % 2 ? .006 : -.004); return [Math.cos(a) * R, v * h, Math.sin(a) * R]; }, n, m, (u, v) => { const i = Math.round(u * n), j = Math.round(v * m); return dye(CANE, k * (o.far ? .85 : (i + j) % 2 ? 1.25 : .55)); }, { under: .5, one: o.full === 'lid' && !o.far }); if (o.far) { s.box([-q * .6, h - .04, -q * .6], [q * .6, h, q * .6], flat(CANE, .4), { skip: 'yxXzZ' }); return; }
  s.tube(Array.from({ length: 19 }, (_, i) => [Math.cos(i / 18 * 6.283) * swell(1), h, Math.sin(i / 18 * 6.283) * swell(1)] as V3), .013, flat(CANE, 1.3 * k), 6); if (r() < .5 && o.full !== 'lid') for (const e of [-1, 1]) s.tube([[e * swell(1), h, -.06], [e * swell(1), h + .07, -.03], [e * swell(1), h + .07, .03], [e * swell(1), h, .06]], .009, CANE, 5);
  if (o.full === 'lid') turned(s, [0, h, 0], [[swell(1) * 1.04, 0], [swell(1), .03], [q * .3, .075], [0, .08]], flat(CANE, .9), 16); else if (c && o.full && HEAPS[o.full]) { const kind = HEAPS[o.full]!; c.at([0, h - .05, 0], 0, () => heap(c, kind, { seed: o.seed, wide: swell(1) * 1.96, deep: swell(1) * 1.96, near: o.near ?? 1, high: .09, round: true })); } else if (o.full) s.at([0, h - .06, 0], 0, () => heapOf(s, o.full as Goods, { seed: o.seed, wide: q * 1.5, deep: q * 1.5 }));
}
export function carton(s: Shape, o: Set & { size?: V3; /** its lid stays down, whatever the seed says */ shut?: boolean }): void {
  const r = dice(o.seed + 170), [w, h, d] = o.size ?? [between(r, .34, .56), between(r, .24, .4), between(r, .28, .4)], c = dyed(pick(r, [[.3, .2, .11], [.34, .24, .14], [.26, .17, .1]] as RGB[]), { grime: .6 }), x = w / 2, z = d / 2; if (o.far) return s.box([-x, 0, -z], [x, h, z], c, { skip: 'y' });
  worn(s, [-x, 0, -z], [x, h, z], c, dye(c, 1.5), .005); if (r() < .3 && !o.shut) for (const e of [-1, 1]) sheetOf(s, (u, v) => [(u - .5) * w, h + v * .09, e * (z + v * .1)], 1, 1, () => dye(c, 1.15), {}); else s.box([-x - .001, h, -.026], [x + .001, h + .0015, .026], dyed([.36, .27, .14], { wet: .4 }), { skip: 'y' }); s.box([-x * .6, h * .3, z], [-x * .05, h * .68, z + .001], pick(r, [PAPER, dyed([.38, .06, .04]), dyed([.08, .2, .26])]), { skip: 'z' }); s.box([x * .2, h * .25, z], [x * .7, h * .3, z + .001], DARK, { skip: 'z' });
}
export type Kindly = 'crates' | 'baskets' | 'cartons' | 'bottles' | 'mixed';
/** A stack that people made in passing: 3 to 9 of them, about 1.2 m wide against a wall behind z = -.3, none straight. */
export function stack(s: Shape, of: Kindly, o: Set & { count?: number }): void {
  const r = dice(o.seed * 29 + 1), n = o.count ?? 5, go = (x: number, y: number, z: number, turn: number, draw: (i: number) => void, i: number): void => s.at([x, y, z], turn, () => draw(i)), hues = ['red', 'yellow', 'blue'] as const, fill: Goods[] = ['oranges', 'greens', 'tomatoes', 'garlic'], one = hues[o.seed % 3]!;
  if (of === 'bottles') { for (let i = 0; i < n; i++) go((i % 3 - 1) * .36 + between(r, -.02, .02), 0, Math.floor(i / 3) * .36 - .12, r() * 360, (k) => gasBottle(s, { seed: o.seed + k * 3, far: o.far, colour: (o.seed + k) % 3 ? 'orange' : 'blue' }), i); return; }
  let x = -.35, y = 0; for (let i = 0; i < n; i++) { const kind = of === 'mixed' ? pick(r, ['crates', 'baskets', 'cartons'] as const) : of, last = i === n - 1 || y > .5 && r() < .6, turn = between(r, -7, 7), full = r() < .6 ? pick(r, fill) : undefined; let up = 0; go(x + between(r, -.02, .02), y, between(r, -.06, .04), turn, () => { if (kind === 'crates') { plasticCrate(s, { seed: o.seed + i, far: o.far, colour: r() < .75 ? one : pick(r, hues), full: last ? full : undefined }); up = .28; } else if (kind === 'baskets') { const h = between(r, .24, .4); basket(s, { seed: o.seed + i, far: o.far, tall: h, size: between(r, .4, .5), full: last ? full ?? 'lid' : 'lid' }); up = h + .05; } else { const h = between(r, .22, .36); carton(s, { seed: o.seed + i, far: o.far, size: [between(r, .36, .5), h, between(r, .3, .38)] }); up = h; } }, i); y += up; if (last || y > .95) { x += .57; y = 0; } }
}
/** A handcart on its two wheels and its leg, loaded; its handles towards +x. The origin is on the ground between the wheels.
 * A parked cart has the grips folded, the leg latched and the top load bound for a 1.3 m shelter. */
export function handcart(s: Shape, o: Set & { load?: 'baskets' | 'cartons' | 'crates' | 'sacks'; parked?: true }): void {
  const r = dice(o.seed * 17 + 2), load = o.load ?? pick(r, ['baskets', 'cartons', 'crates', 'sacks'] as const);
  const y = .5, x = .72, z = .36, c = flat(PLANK, 1.2), width = o.parked ? .424 : .44;
  if (o.far) {
    for (const b of [-1, 1]) s.box([-.32, 0, b * width - .03], [.32, .62, b * width + .03], DARK);
    s.box([-x, y - .06, -z], [x, y, z], c);
    for (const b of [-1, 1]) s.tube([[x, y - .03, b * .28], [x + (o.parked ? .303 : .55), .86, b * .26]], .03, WOOD, 3);
  } else {
    for (const b of [-1, 1]) {
      tyre(s, [0, .32, b * width], .32, 9, painted([.3, .06, .04]));
      s.tube([[-x, y - .05, b * .28], [x - .1, y - .05, b * .28],
        [x + (o.parked ? .211 : .5), .84, b * .26], [x + (o.parked ? .326 : .62), .87, b * .26]], .024, WOOD, 7, true);
      s.tube([[x - .12, y - .06, b * .24], [x - .08, 0, b * .27]], .018, STEEL, 6);
    }
    const axle = o.parked ? .451 : .46, tie = x + (o.parked ? .189 : .45);
    s.tube([[0, .32, -axle], [0, .32, axle]], .017, STEEL, 6);
    s.tube([[tie, .815, -.26], [tie, .815, .26]], .017, RUB, 7);
    for (const b of [-.27, .27]) s.box([-.09, .32, b - .02], [.09, y - .05, b + .02], STEEL);
    for (let i = 0; i < 6; i++) s.box([-x + i * x / 3 + .005, y - .025, -z - r() * .02], [-x + (i + 1) * x / 3 - .005, y, z + r() * .02], flat(PLANK, between(r, .9, 1.4)));
  }
  if (o.parked) {
    // The old gap below the shafts is where feet met the invisible
    // end of the cart. Show the latch and the two kick braces there.
    s.box([x + .139, .394, -.341], [x + .272, .497, .341], c);
    for (const b of [-1, 1]) s.tube([[x - .087, .013, b * .27], [x + .213, .457, b * .261], [x + .189, .815, b * .26]], .019, STEEL, 5);
  }
  const put = (X: number, Y: number, Z: number, i: number): void => s.at([X, Y, Z], between(r, -5, 5), () => {
    const q = { seed: o.seed * 5 + i, far: o.far };
    if (load === 'baskets') basket(s, { ...q, size: .43, tall: o.parked ? .275 : .36, full: Y > .8 ? pick(r, ['greens', 'lid', 'oranges'] as const) : 'lid' });
    else if (load === 'cartons') carton(s, { ...q, size: o.parked ? [.44, .25, .33] : [.44, .34, .33], shut: o.parked });
    else if (load === 'crates') plasticCrate(s, { ...q, full: Y > (o.parked ? .7 : 1) ? 'greens' : undefined });
    else soft(s, [0, 0, 0], [.52, .24, .36], dyed([.36, .3, .2], { grime: .5 }), i, o.far ? 6 : 12, 3);
  });
  const H = load === 'baskets' ? (o.parked ? .358 : .43) : load === 'cartons' ? (o.parked ? .256 : .34) : load === 'crates' ? .28 : .21;
  const rows = load === 'baskets' || o.parked && load === 'crates' ? 2 : 3;
  for (let k = 0; k < rows; k++) for (let i = 0; i < 3; i++) for (const e of load === 'baskets' ? [0] : [-1, 1])
    if (k < 2 || r() < .55) put(-.46 + i * .47, y + k * H, e * .18, k * 6 + i * 2 + (e > 0 ? 1 : 0));
  if (!o.far) for (const X of [-.3, .22]) s.tube([[X, y, z + .03], [X + .02, y + H * 2 + .02, z - .06], [X, y + H * 2 + .05, 0], [X - .02, y + H * 2 + .02, -z + .06], [X, y, -z - .03]], .008, dyed([.42, .33, .18]), 4);
}

/** A round bamboo bird cage, .32 wide and .45 high under its hook. The origin is the hook, or the hand that carries it. */
export function birdCage(s: Shape, o: Set & { bird?: 'green' | 'yellow' | 'none' }): void {
  const r = dice(o.seed + 210), R = .16, y0 = -.5, h = .27, c = flat(dyed([.36, .17, .06], { wet: .25, grime: .5 }), between(r, .8, 1.15)), n = o.far ? 6 : 26, t = o.far ? .006 : .0026, dome = (a: number, k: number): V3 => { const b = k * Math.PI / 2; return [Math.cos(a) * R * Math.cos(b), y0 + h + Math.sin(b) * .135, Math.sin(a) * R * Math.cos(b)]; }; turned(s, [0, y0 - .03, 0], [[R * .9, 0], [R + .008, .006], [R + .008, .034], [R - .006, .034], [R - .006, .014], [0, .014]], flat(c, .85), o.far ? 7 : 22);
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, foot: V3 = [Math.cos(a) * R, y0, Math.sin(a) * R]; s.tube(o.far ? [foot, dome(a, 0), [0, y0 + h + .13, 0]] : [foot, dome(a, 0), dome(a, .3), dome(a, .6), dome(a, .93)], t, c, 3); } for (const y of o.far ? [y0 + h] : [y0 + .09, y0 + .18, y0 + h]) s.tube(Array.from({ length: o.far ? 7 : 21 }, (_, i) => { const a = i / (o.far ? 6 : 20) * 6.2832; return [Math.cos(a) * (R + .003), y, Math.sin(a) * (R + .003)] as V3; }), o.far ? .006 : .0045, flat(c, .8), 4);
  turned(s, [0, y0 + h + .125, 0], [[.022, 0], [.026, .012], [.012, .03], [.004, .04]], flat(c, .7), o.far ? 5 : 10); s.tube([[0, y0 + h + .16, 0], [0, -.036, 0], [.014, -.03, 0], [.022, -.018, 0], [.02, -.004, 0], [.01, .003, 0], [-.002, 0, 0], [-.008, -.008, 0]], .0045, BRASS, 5); if (!o.far) { s.tube([[-R, y0 + .11, .02], [R, y0 + .11, .02]], .005, WOOD, 6); for (const e of [-1, 1]) turned(s, [e * R * .82, y0 + .07, -.03], [[.014, 0], [.02, .03], [.016, .03], [0, .012]], CHINA, 9); }
  if (o.bird === 'none') return; const g = (o.bird ?? (o.seed % 2 ? 'green' : 'yellow')) === 'green', body = plain(g ? [.16, .42, .03] : [.72, .46, .02], { wet: .15 }), head = plain(g ? [.5, .5, .03] : [.75, .5, .03], { wet: .15 }); s.at([between(r, -.05, .05), y0 + .115, .02], between(r, -70, 70), () => { soft(s, [0, 0, 0], [.052, .075, .06], body, 1, o.far ? 5 : 10, 2.1); if (o.far) return; soft(s, [0, .062, .018], [.044, .042, .046], head, 2, 9, 2.1); sheetOf(s, (u, v) => [(v - .5) * .02 * (1.3 - u * .5), .02 - u * .075, -.018 - u * .05], 2, 1, () => flat(body, .6), {}); turned(s, [0, .074, .031], [[.006, -.004], [.004, .004], [0, .008]], plain([.6, .3, .12]), 5); for (const e of [-1, 1]) { s.box([e * .0185 - .003, .08, .02], [e * .0185 + .003, .086, .026], DARK); sheetOf(s, (u, v) => [e * (.027 - u * .006), .062 - u * .058, .018 - v * .035 - u * .02], 2, 1, () => flat(body, .72), {}); } });
}

// ---- plants
/** One leaf from its stem's end: along +x, drooping, creased along the middle, its veins paler than the rest. */
function leaf(s: Shape, at: V3, turn: number, L: number, droop: number, c: RGB, seed: number, fine: Near, one?: boolean): void {
  const r = dice(Math.floor(seed * 1e6)), twist = between(r, -.35, .35), wide = between(r, .6, .8), curl = between(r, .1, .24), nu = [1, 3, 10][fine]!, nv = [1, 2, 6][fine]!, k = between(r, .8, 1.25), roll = between(r, -.5, .5), young = between(r, -.02, .05);
  s.at(at, turn, () => sheetOf(s, (u, v) => { const e = (v - .5) * 2, w = Math.sin(Math.min(1, u ** .6) * Math.PI) ** .7 * L * wide * .5 * (1 - u * .1) + (fine ? 0 : L * .16 * (1 - u)), lift = Math.sin(u * 1.5) * L * .22 - u * u * L * droop; return [u * L * (1 - droop * .25 * u), lift + Math.abs(e) ** 1.4 * w * curl * 1.6 + e * twist * w + (fine > 1 ? Math.sin(u * 17 + e * 3) * L * .008 : 0), -e * w]; }, nu, nv, (u, v) => { const e = Math.abs(v - .5) * 2, side = fine > 1 ? Math.round(u * nu - e * 1.6) % 2 === 0 : false, vein = fine && e < .1 ? 2.1 : side ? 1.22 : .95, m = k * vein * (1.05 - e * .16), warm = vein > 1.5 ? .05 : young; return plain([c[0] * m + warm, c[1] * m + warm * 1.1, c[2] * m], { wet: .5 }); }, { under: 1.15, one }), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), roll));
}
export type Near = 0 | 1 | 2;
/** from young yellow-green to old and dark */
const LEAF: readonly RGB[] = [[.2, .26, .03], [.12, .2, .025], [.07, .155, .02], [.045, .12, .02], [.03, .085, .022], [.022, .06, .02]];
export const potOf = (s: Shape, q: number, foot: number, fine: Near): void => turned(s, [0, 0, 0], fine ? [[q * .68, 0], [q * .95, foot * .8], [q * 1.1, foot * .8], [q * 1.14, foot * .84], [q * 1.14, foot * .97], [q * 1.1, foot], [q * .98, foot], [q * .95, foot * .9], [0, foot * .9]] : [[q * .7, 0], [q * 1.1, foot], [0, foot]], CLAY, [6, 14, 34][fine]!, { paints: fine ? [...Array(7).fill(CLAY), SOIL] as Paint[] : [CLAY, SOIL] });
/** A clay pot with big leaves, its foot at the origin. `size` is about its height. `close`: fine enough to stand half a metre from the lens. */
export function leafPot(s: Shape, o: Plant & { size?: number; close?: boolean; pot?: boolean }): void {
  const r = dice(o.seed * 41 + 6), z = o.size ?? .6, fine: Near = o.far ? 0 : o.close ? 2 : 1, foot = o.pot === false ? 0 : z * .42, q = z * .24, stand = o.of !== 'leaves', leaves = o.of !== 'stand', age = r() * 2;
  if (foot && stand) { potOf(s, q, foot, fine); if (fine > 1) { const e = dice(o.seed + 9); for (let i = 0; i < 26; i++) { const a = e() * 6.283, d = Math.sqrt(e()) * q * .85; soft(s, [Math.cos(a) * d, foot * .885, Math.sin(a) * d], [.02, .014, .018], flat(SOIL, between(e, .7, 2)), i, 5); } } }
  const n = o.far ? 9 : fine > 1 ? 27 : 21; for (let i = 0; i < n; i++) { const a = i * 2.4 + between(r, -.3, .3), out = between(r, .08, .46) * z, up = foot + between(r, .16, .72) * z * (1.15 - out / z * .7), L = z * between(r, .2, .38), turn = -a * 57.3 + between(r, -25, 25), droop = between(r, .3, .95), c = LEAF[Math.min(5, Math.floor(r() * 4 + age * (1 - up / z * .5)))]!, one = r(), base: V3 = [Math.cos(a) * q * .25, foot * .88, Math.sin(a) * q * .25], tip: V3 = [Math.cos(a) * out, up, Math.sin(a) * out];
    if (fine && stand) s.tube(Array.from({ length: fine > 1 ? 7 : 4 }, (_, j, m = fine > 1 ? 6 : 3) => { const g = j / m, b = g ** 1.5; return [base[0] + (tip[0] - base[0]) * b, base[1] + (tip[1] - base[1]) * Math.sin(g * 1.75) / Math.sin(1.75), base[2] + (tip[2] - base[2]) * b] as V3; }), z * .008, plain([.17, .24, .07], { wet: .4 }), fine > 1 ? 7 : 4);
    if (leaves) leaf(s, tip, turn, L, droop, c, one, fine, o.one); }
}
/** The pinks of bougainvillea: deep, middling, pale, and one that has nearly gone white. */
export const PINKS: readonly RGB[] = [[.6, .01, .11], [.82, .025, .16], [.88, .07, .19], [.88, .2, .3], [.86, .44, .48]];
/** one flower: three paper bracts, each deeper at its foot and faded at its edge, round a tiny cream flower */
function bracts(s: Shape, at: V3, q: number, seed: number, shade: number, fine: Near, one?: boolean): void {
  const r = dice(Math.floor(seed * 1e6)), a0 = r() * 6.283, tilt = between(r, .25, .8), c = PINKS[Math.max(0, Math.min(4, Math.round(shade + between(r, -.9, .9))))]!, k = between(r, .8, 1.15), fade = r() < .3 ? between(r, .35, .75) : between(r, .05, .25), n = fine ? 2 : 1;
  s.at(at, r() * 360, () => { for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094, ca = Math.cos(a), sa = Math.sin(a); sheetOf(s, (u, v) => { const e = (v - .5) * 2, w = Math.sin(Math.min(1, u * .8 + .2) * Math.PI) ** .7 * q * .6 + (fine ? 0 : q * .12), d = u * q; return [ca * d - sa * e * w, Math.sin(u * 1.7) * q * tilt + Math.abs(e) * w * .35, sa * d + ca * e * w]; }, n, n, (u, v) => { const m = k * (.62 + u * .45), f = fade * u ** 1.5 + Math.abs(v - .5) * fade * .4; return plain([c[0] * m * (1 - f) + .8 * f, c[1] * m * (1 - f) + .66 * f, c[2] * m * (1 - f) + .68 * f], { wet: .1 }); }, { under: 1.05, one }); } if (fine > 1 && seed < .4) turned(s, [0, q * .12, 0], [[q * .04, 0], [q * .13, q * .3], [0, q * .33]], plain([.75, .72, .5]), 4); }, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), between(r, .1, 1.5)));
}
/** Bougainvillea in a pot, in long arching branches with its flowers in bunches; `close` as for leafPot. */
export function bougainvillea(s: Shape, o: Plant & { size?: number; close?: boolean; pot?: boolean }): void {
  const r = dice(o.seed * 43 + 9), z = o.size ?? .7, fine: Near = o.far ? 0 : o.close ? 2 : 1, foot = o.pot === false ? 0 : z * .3, q = z * .2, stand = o.of !== 'leaves', leaves = o.of !== 'stand', own = 1 + r() * 1.4; if (foot && stand) potOf(s, q, foot, fine);
  const n = o.far ? 5 : 12; for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), out = between(r, .2, .62) * z, top = foot + between(r, .35, .85) * z, at = (t: number): V3 => [Math.cos(a) * out * t ** 1.2, foot * .9 + (top - foot * .9) * Math.sin(t * 2) / Math.sin(2) * (1.18 - t * .18), Math.sin(a) * out * t ** 1.2];
    if (fine && stand) s.tube((fine > 1 ? [0, .15, .3, .45, .6, .75, .88, 1] : [0, .3, .6, 1]).map(at), z * .007, dyed([.2, .15, .08]), 5);
    for (let j = 0, m = o.far ? 2 : fine > 1 ? 12 : 5; j < m; j++) { const t = .25 + .75 * j / m, b = at(t), d = z * .05, w: V3 = [b[0] + between(r, -d, d), b[1] + between(r, -d, d), b[2] + between(r, -d, d)], turn = r() * 360, L = z * between(r, .05, .09), c = LEAF[1 + Math.floor(r() * 4)]!, k = r(); if (leaves) leaf(s, w, turn, L, .4, c, k, fine ? 1 : 0, o.one); }
    for (let g = 0, bunches = o.far ? 1 : 4; g < bunches; g++) { const b = at(o.far ? .85 : .55 + .15 * g), shade = own + between(r, -1, 1.6), m = o.far ? 3 : fine > 1 ? 11 : 5; for (let j = 0; j < m; j++) { const d = z * (o.far ? .1 : .075), w: V3 = [b[0] + between(r, -d, d), b[1] + between(r, -d * .5, d), b[2] + between(r, -d, d)], big = z * between(r, .026, .038) * (o.far ? 3.6 : fine > 1 ? 1 : 1.55), k = r(); if (leaves) bracts(s, w, big, k, shade, fine, o.one); } } }
}
/** A creeper that has grown over a balcony's edge or down a wall. The origin is the middle of the edge; it hangs before it, to `drop` below. */
export function vines(s: Shape, o: Plant & { wide: number; drop: number; /** 0 to 1: how much of it is bougainvillea in flower */ flowers?: number }): void {
  const r = dice(o.seed * 47 + 11), f = o.flowers ?? 0, fine: Near = o.far ? 0 : 1, n = Math.max(2, Math.round(o.wide * (o.far ? 2 : 5))), stand = o.of !== 'leaves', leaves = o.of !== 'stand', tone = r() * 2, own = 1 + r() * 1.4;
  const sprig = (at: V3, turn: number, L: number, droop: number, flower: number): void => { const c = LEAF[Math.min(5, Math.floor(.6 + r() * 3.4 + tone * .8))]!, k = r(), pink = r() < f, w: V3[] = [0, 1].map(() => [at[0] + between(r, -.05, .05), at[1] + between(r, -.04, .04), at[2] + between(r, 0, .05)] as V3); if (!leaves) return; if (!pink) leaf(s, at, turn, L, droop, c, k, fine, o.one); else for (let i = 0; i < (o.far ? 1 : 2); i++) bracts(s, w[i]!, flower, (k + i * .31) % 1, own, fine, o.one); };
  for (let i = 0; i < n; i++) { const x = (i + r()) / n * o.wide - o.wide / 2, L = o.drop * between(r, .25, 1) * (.55 + .45 * Math.sin((x / o.wide + .5) * 3.14)), sway = between(r, -.22, .22), at = (t: number): V3 => t < .16 ? [x, .03 + Math.sin(t / .16 * 1.57) * .1, -.12 + t / .16 * .2] : [x + sway * (t - .16) + Math.sin(t * 7 + i) * .035, .13 - (t - .16) / .84 * L, .08 + Math.sin(t * 5 + i) * .03]; if (!o.far && stand) s.tube([at(0), at(.16), at(.45), at(.72), at(1)], .005, dyed([.16, .14, .06]), 3);
    const m = Math.max(2, Math.round(L * (o.far ? 5 : 12))); for (let j = 0; j < m; j++) { const b = at(j / m), w: V3 = [b[0] + between(r, -.05, .05), b[1], b[2] + between(r, 0, .06)]; sprig(w, between(r, -190, 10), between(r, .1, .19) * (o.far ? 1.7 : 1), between(r, .4, .9), o.far ? .11 : .042); } }
  // the bush it hangs down from, thick over the edge
  for (let i = 0, m = Math.round(o.wide * (o.far ? 10 : 50)); i < m; i++) { const x = between(r, -.5, .5) * o.wide, k = r(), hump = .6 + .4 * Math.sin(x * 4.1 + o.seed), at: V3 = [x, -.12 + k * .42 * hump, between(r, -.12, .1) + (1 - k) * .2 * hump]; sprig(at, between(r, -200, 20), between(r, .12, .23) * (o.far ? 1.5 : 1), between(r, .2, .8), o.far ? .12 : .045); }
}
