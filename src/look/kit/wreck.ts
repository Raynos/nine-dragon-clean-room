// The night market of mission 1 (row L23): what breaks in it, broken, and what a market has that a street has not: lamp posts, a grille over
// the stair, ice, a fish tank, a hose, and its own great sign. All of it is called through the street kit (block.ts). What breaks has the
// same origin, options and outline as the whole thing, so that one can be shown in the other's place.
import * as THREE from 'three/webgpu';
import { shutter as rolled } from '../doors/fronts';
import { awning, type AwningCloth } from '../green/awning';
import type { Green } from '../green/green';
import { heap, type Heaped } from '../green/goods';
import type { Paint, Shape, V3 } from '../parts/shape';
import { dice } from '../stand/street';
import { BLACK, BRASS, CLOTHS as DYES, DARK, INOX, PALE, PLANK, RUB, STEEL, WORN_INOX, ball, between, dye, dyed, least, p, painted, pick, plain, turned, wire, worn, type Dice, type RGB } from '../things/make';
import { sheetOf } from '../things/market';

const lean = (x: number, z: number, y = 0): THREE.Quaternion => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * Math.PI / 180, y * Math.PI / 180, z * Math.PI / 180, 'YXZ'));
const WET = plain([.012, .014, .016], { wet: 1 }), GLASS = plain([.16, .3, .3], { wet: 1 }), RED_GLASS = plain([.3, .012, .012], { wet: 1 });

/** a plank that has snapped: straight at x0, three long splinters at x1 */
function snapped(s: Shape, x0: number, x1: number, y: number, z0: number, z1: number, thick: number, paint: Paint, r: Dice): void {
  const d = Math.sign(x1 - x0), end = x1 - d * .02; s.box([Math.min(x0, end), y - thick, z0], [Math.max(x0, end), y, z1], paint, { bevel: .003 }); if (least(s)) return;
  for (let i = 0; i < 3; i++) { const a = z0 + (z1 - z0) * i / 3, b = z0 + (z1 - z0) * (i + 1) / 3, tip: V3 = [end + d * between(r, .05, .17), y - thick * between(r, .2, .8), between(r, a, b)], c: V3[] = [[end, y - thick, a], [end, y - thick, b], [end, y, b], [end, y, a]]; for (let k = 0; k < 4; k++) { const u = c[k]!, v = c[(k + 1) % 4]!, w = d > 0 ? [u, v, tip] : [v, u, tip], e = [0, 1, 2].map((q) => w[1]![q]! - w[0]![q]!), f = [0, 1, 2].map((q) => w[2]![q]! - w[0]![q]!), n: V3 = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!], l = Math.hypot(...n) || 1, ids = w.map((q) => s.point(q, [n[0] / l, n[1] / l, n[2] / l], q[0], q[2], BARE_WOOD)); s.tri(ids[0]!, ids[1]!, ids[2]!); } }
}
const BARE_WOOD = p('wood-planks', [2, 1.7, 1.25], { grime: 0, wet: .1 });
/** a splinter of glass or ice lying on the ground: a flat three- or four-cornered piece with a thickness */
function shard(s: Shape, at: V3, size: number, paint: Paint, r: Dice, thick = .004): void {
  const n = r() < .5 ? 3 : 4, a0 = r() * 6.28, tilt = between(r, -.25, .25), q = Array.from({ length: n }, (_, i): V3 => { const a = a0 - i / n * 6.283 + between(r, -.35, .35), k = size * between(r, .3, .62); return [at[0] + Math.cos(a) * k, at[1] + thick + Math.max(0, Math.cos(a - a0) * k * tilt), at[2] + Math.sin(a) * k]; }), nx = between(r, -.16, .16), nz = between(r, -.16, .16), up: V3 = [nx, .98, nz];
  const ids = q.map((v) => s.point(v, up, v[0], v[2], paint)); for (let i = 1; i + 1 < n; i++) s.tri(ids[0]!, ids[i]!, ids[i + 1]!); if (least(s)) return;
  for (let i = 0; i < n; i++) { const u = q[i]!, v = q[(i + 1) % n]!; s.quad([v[0], at[1], v[2]], [u[0], at[1], u[2]], u, v, dye(paint, 1.6)); }
}
/** a puddle, a hand's thickness of nothing: dark and level, with an uneven edge */
function puddle(s: Shape, x: number, z: number, wide: number, deep: number, r: Dice, y = .004): void { const n = 18, a0 = r() * 6, mid = s.point([x, y, z], [0, 1, 0], 0, 0, WET), ids = Array.from({ length: n }, (_, i) => { const a = -i / n * 6.283, k = .8 + .14 * Math.sin(a * 3 + a0) + .08 * Math.sin(a * 7 + a0 * 2); return s.point([x + Math.cos(a) * wide * .5 * k, y - .003, z + Math.sin(a) * deep * .5 * k], [0, 1, 0], 0, 0, WET); }); for (let i = 0; i < n; i++) s.tri(mid, ids[i]!, ids[(i + 1) % n]!); }

const SOLD: readonly Heaped[] = ['fish', 'oranges', 'greens', 'tomatoes', 'mangoes', 'garlic'], ONE: Record<string, RGB> = { oranges: [.62, .2, .015], tomatoes: [.45, .03, .02], mangoes: [.6, .36, .05], garlic: [.55, .5, .42], greens: [.08, .2, .03], fish: [.3, .32, .34] };
/** A stall that somebody has gone through. Origin as the stall's: the middle of its back, on the ground. It stays inside the whole one's outline and under .7 m */
export function stallDown(s: Shape, c: Green, o: { seed: number; wide: number; deep: number; /** ice and fish, and red glass from the sign: the one he falls into */ ice?: boolean; /** what it sold; by its seed if left out */ sells?: Heaped }): void {
  const r = dice(o.seed * 23 + 4), W = o.wide / 2, D = o.deep, side = o.seed % 2 ? 1 : -1, br = side * between(r, -.12, .22) * W, h = .74, few = !!least(s), of = o.ice ? ['fish', 'fish'] as const : o.sells ? [o.sells, o.sells] as const : [SOLD[Math.floor(r() * SOLD.length)]!, SOLD[Math.floor(r() * SOLD.length)]!] as const;
  // the longer half still leans on its outer legs, its broken end on the ground; the other half lies nearly flat
  for (const half of [-1, 1]) { const tall = half === side, x0 = half * W, long = Math.abs(x0 - br), drop = tall ? Math.asin(Math.min(.95, (h - .16) / long)) : Math.asin(Math.min(.9, .17 / long)), deg = drop * 180 / Math.PI * half, top = tall ? h - .02 : .22, twist = tall ? 0 : between(r, 3, 8) * -half;
    s.at([x0, top, D / 2], twist, () => { for (let i = 0; i < 4; i++) { const z0 = -D / 2 + i * D / 4 + .006, L = Math.min(long - .1, long * between(r, .72, .95)); if (!tall && i === 3 && r() < .5) continue; snapped(s, 0, -half * L, between(r, -.006, .006), z0, z0 + D / 4 - .012, .035, dye(PLANK, between(r, .8, 1.35)), r); }
      s.box([Math.min(-half * .1, -half * .16), -.085, -D / 2 + .05], [Math.max(-half * .1, -half * .16), -.036, D / 2 - .05], dye(PLANK, .8)); }, lean(0, deg));
    if (tall) for (const z of [.07, D - .1]) s.box([x0 - half * .03 - .03, 0, z], [x0 - half * .03 + .03, h - .05, z + .06], PLANK, { skip: 'y' }); }
  // legs, trays and boards thrown about, all within the outline
  const inX = (k: number): number => between(r, -W + k, W - k), inZ = (k: number): number => between(r, k, D - k);
  for (let i = 0; i < 2; i++) s.at([inX(.4), .032, inZ(.25)], between(r, -60, 60), () => snapped(s, -.33, .3, .03, -.03, .03, .06, PLANK, r));
  for (let i = 0; i < 3; i++) s.at([inX(.36), .05 + i * .05, inZ(.32)], between(r, -40, 40), () => { const w = .27, d = .28, b = dye(PALE, between(r, .8, 1.2)); s.box([-w, 0, -d], [w, .012, d], b); for (const e of [-1, 1]) { s.box([e * w - .008, 0, -d], [e * w + .008, .1, d], b); if (e > 0 || i % 2) s.box([-w, 0, e * d - .008], [w, .1, e * d + .008], b); } }, lean(between(r, -16, 16), i === 2 ? between(r, 25, 50) : between(r, -12, 12)));
  // its cloth, torn off at one end and trodden on
  { const dyes = pick(r, DYES), x0 = -side * W * .92, x1 = br + side * .1; sheetOf(s, (u, v) => { const x = x0 + (x1 - x0) * u, k = Math.sin(u * 9 + v * 4) * Math.sin(v * 7 - u * 3); return [x + Math.sin(v * 8) * .02, .012 + .055 * (.5 + .5 * k) * (1 - v * .4) + .1 * (1 - v) * (.5 + .5 * Math.sin(u * 5)), D - .42 + .4 * v + .02 * Math.sin(u * 14)]; }, few ? 6 : 22, few ? 2 : 6, (_, v) => dyed([dyes[0] * (1 - v * .3), dyes[1] * (1 - v * .3), dyes[2] * (1 - v * .3)], { wet: .7, grime: 1 }), { one: false }); }
  // what it sold: two spilled heaps, and single ones that have rolled as far as the edge
  if (o.ice) for (let i = 0; i < (few ? 5 : 16); i++) { const g = (i * 2.4) % 6.283, k = Math.sqrt((i + .5) / 16), [a, b] = FISH[i % 3]!; s.at([Math.cos(g) * k * W * .72, .06 + .16 * (1 - k * k), D * .5 + Math.sin(g) * k * D * .34], between(r, 0, 360), () => fish(s, between(r, .26, .36), plain(a, { wet: 1 }), plain(b, { wet: 1 }), true)); }
  else of.forEach((g, i) => { const x = i ? br - side * between(r, .25, .45) * W : br + side * .16, w = Math.min(W * .8, between(r, .6, .85)), d = Math.min(D * .72, .62); if (g === 'fish') { for (let k = 0; k < (few ? 3 : 8); k++) { const [a, b] = FISH[k % 3]!; s.at([Math.max(-W + .2, Math.min(W - .2, x + between(r, -.5, .5) * w)), .012 + k * .012, D * (i ? .6 : .5) + between(r, -.38, .38) * d], between(r, 0, 360), () => fish(s, between(r, .26, .36), plain(a, { wet: 1 }), plain(b, { wet: 1 }), true)); } return; } c.at([Math.max(-W + w / 2, Math.min(W - w / 2, x)), i ? .02 : .06, D * (i ? .6 : .5)], between(r, -14, 14), () => heap(c, g, { seed: o.seed * 5 + i, wide: w, deep: d, near: 1, high: between(r, .1, .16) })); });
  if (!o.ice && !few) for (let i = 0; i < 9; i++) { const g = of[i % 2]!; if (g === 'fish' || g === 'greens') continue; const q = ONE[g]!, k = between(r, .8, 1.15), m = g === 'garlic' ? .028 : .037; ball(s, [inX(.06), m, between(r, D * .45, D - .05)], m, plain([q[0] * k, q[1] * k, q[2] * k], { wet: .5 }), 7); }
  if (!few) { const c = o.ice ? null : ONE[of[0]] ?? null; trodden(s, br - side * W * .1, D * .56, W * 1.5, D * .8, o.ice ? .12 : .02, c, r); }
  puddle(s, br * .6, D * .62, o.wide * .7, D * .66, r); if (o.ice) ice(s, { seed: o.seed + 1, wide: o.wide * .9, deep: D * .84, back: .08, high: .2, red: true });
}

/** Crushed ice, wet and grey, its back edge `back` metres before the origin. It is as clear as it is thin: at its rim the dark floor shows through it. A few
 *  big lumps lie in it, and with `red` some bent pieces of the sign's tubes */
export function ice(s: Shape, o: { seed: number; wide: number; deep: number; high: number; back?: number; red?: boolean }): void {
  const r = dice(o.seed * 31 + 9), W = o.wide / 2, D = o.deep / 2, z0 = (o.back ?? 0) + D, few = !!least(s), p0 = r() * 6, p1 = r() * 6;
  // its outline goes in and out, and its top is lumpy
  const at = (x: number, z: number): number => { const a = Math.atan2(z / D, x / W), rim = .82 + .11 * Math.sin(a * 3 + p0) + .07 * Math.sin(a * 7 + p1), q = Math.hypot(x / W, z / D) / rim; return q > 1 ? -.012 : o.high * (1 - q * q) ** .75 * (.78 + .22 * Math.sin(x * 13 + p0) * Math.cos(z * 15 + p1)) + .006 * Math.sin(x * 61 + p1) * Math.sin(z * 57); };
  // broken small: every grain a flat face of its own, all of nearly one grey, and only a few turned to the light
  const step = few ? .13 : .026, n = Math.max(4, Math.round(o.wide / step)), m = Math.max(4, Math.round(o.deep / step)), top: V3[][] = [];
  for (let j = 0; j <= m; j++) { top.push([]); for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * W + between(r, -.4, .4) * step, z = (j / m * 2 - 1) * D + between(r, -.4, .4) * step, h = at(x, z); top[j]!.push([x, h > 0 ? h + between(r, -.17, .2) * step * Math.min(1, h / .03) : h, z0 + z]); } }
  const grey = (y: number, k: number): Paint => { const thick = Math.min(1, Math.max(0, y) / .07), v = (.14 + .86 * thick) * k; return plain([.018 + .15 * v, .022 + .182 * v, .025 + .196 * v], { wet: .8 }); };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = top[j]![i]!, b = top[j]![i + 1]!, c = top[j + 1]![i]!, d = top[j + 1]![i + 1]!; if (Math.max(a[1], b[1], c[1], d[1]) <= 0) continue; for (const q of (r() < .5 ? [[a, c, d], [a, d, b]] : [[a, c, b], [b, c, d]]) as [V3, V3, V3][]) { const k = between(r, .8, 1.15) * (r() < .03 ? 1.6 : 1); facet(s, q, q.map((v) => grey(v[1], k)) as [Paint, Paint, Paint]); } }
  const spot = (far = .75): [number, number] => { const a = r() * 6.283, k = Math.sqrt(r()) * far; return [Math.cos(a) * k * W, Math.sin(a) * k * D]; }, big = few ? 4 : Math.round(9 + 5 * Math.min(1.5, o.wide * o.deep));
  for (let i = 0; i < big; i++) { const [x, z] = spot(i < 4 ? .55 : .85), size = i < 4 ? between(r, .13, .2) : between(r, .05, .1); clear(s, [x, Math.max(0, at(x, z)) + size * .1, z0 + z], size, r); }
  if (o.red) for (let i = 0; i < (few ? 2 : 6); i++) { const [x, z] = spot(.7); bent(s, [x, Math.max(0, at(x, z)) + .012, z0 + z], r); }
}
/** one flat face, each corner with its own tone */
function facet(s: Shape, q: readonly [V3, V3, V3], of: readonly [Paint, Paint, Paint]): void {
  const [a, b, c] = q, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const, N: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N); if (l < 1e-9) return;
  const M: V3 = [N[0] / l, N[1] / l, N[2] / l], id = q.map((p2, i) => s.point(p2, M, p2[0], p2[2], of[i]!)); s.tri(id[0]!, id[1]!, id[2]!);
}
/** a lump broken off a block, sunk a third into the heap: twenty uneven faces, clearer here and milkier there */
function clear(s: Shape, at: V3, size: number, r: Dice): void {
  const g = 1.618, turn = r() * 6.283, sx = between(r, .75, 1.15), sz = between(r, .6, .95), raw = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]];
  const c = raw.map(([x, y, z]): V3 => { const k = size * .5 / 1.9 * between(r, .72, 1.3), X = x! * k * sx, Z = z! * k * sz; return [at[0] + X * Math.cos(turn) - Z * Math.sin(turn), Math.max(.001, at[1] + y! * k * .8), at[2] + X * Math.sin(turn) + Z * Math.cos(turn)]; }), tone = c.map(() => { const k = r() ** 1.6; return plain([.06 + .24 * k, .08 + .28 * k, .09 + .3 * k], { wet: .95 }); });
  for (const [a, b, d] of [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]] as const) facet(s, [c[a]!, c[b]!, c[d]!], [tone[a]!, tone[b]!, tone[d]!]);
}
/** a piece of the sign's glass tube, bent as the letter was, 12 to 30 cm long */
function bent(s: Shape, at: V3, r: Dice): void { const turn = r() * 6.283, q = between(r, .09, .2), arc = between(r, 1.1, 1.9), up = between(r, -.12, .3), n = 7; s.tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = turn + arc * (i / n - .5), x = (Math.cos(a) - Math.cos(turn)) * q, z = (Math.sin(a) - Math.sin(turn)) * q; return [at[0] + x, Math.max(.012, at[1] + (x * Math.cos(turn + 1.57) + z * Math.sin(turn + 1.57)) * up), at[2] + z]; }), .0145, dye(RED_GLASS, between(r, .8, 1.3)), 8, true); }
/** What wood and fruit become under boots: dark splinters lying all ways in a heap, and pulp. Within `wide` by `deep`, most of it in the middle */
function trodden(s: Shape, x: number, z: number, wide: number, deep: number, y: number, pulp: RGB | null, r: Dice): void {
  const DARK_WOOD = [dye(PLANK, .55), dye(PLANK, .8), p('wood-dark', [.9, .65, .5], { wet: .5, grime: .6 })] as const, near = (k: number): number => (r() + r() - 1) * k / 2;
  for (let i = 0; i < 16; i++) { const long = between(r, .05, .17), w = between(r, .006, .02); s.at([x + near(wide), y + between(r, .008, .05), z + near(deep)], r() * 360, () => s.box([-long, 0, -w], [long * between(r, .5, 1), between(r, .005, .013), w], DARK_WOOD[i % 3]!, { skip: 'y' }), lean(between(r, -9, 9), between(r, -14, 14))); }
  if (pulp) for (let i = 0; i < 9; i++) { const q = between(r, .025, .06), k = between(r, .3, .6); ball(s, [x + near(wide * 1.1), .006, z + near(deep * 1.1)], q, plain([pulp[0] * k, pulp[1] * k, pulp[2] * k], { wet: .95 }), 7, .22); }
}
/** Pieces of glass on the ground, red from the sign or clear from the tank. Origin: their middle */
export function shards(s: Shape, o: { seed: number; wide: number; red?: boolean }): void { const r = dice(o.seed * 17 + 1), n = Math.round(o.wide * (least(s) ? 4 : 11)); for (let i = 0; i < n; i++) { const a = r() * 6.283, k = r() ** .7 * o.wide / 2; shard(s, [Math.cos(a) * k, .003, Math.sin(a) * k], between(r, .03, .13) * (r() < .1 ? 1.8 : 1), o.red ? dye(RED_GLASS, between(r, .35, .9)) : dye(GLASS, between(r, .3, .8)), r); } }

const CLOTHS = ['red', 'teal', 'rose'] as const;
/** what the kit's awning is made of, so that the one lying down is the same one */
export const awningOf = (o: { seed: number; wide: number; cloth?: AwningCloth; reach?: number }): { seed: number; wide: number; out: number; cloth: AwningCloth; near: 1 } => { const r = dice(o.seed * 7 + 2); return { seed: o.seed, wide: o.wide, out: o.reach ?? between(r, 2.3, 2.8), cloth: o.cloth ?? CLOTHS[Math.floor(r() * 3)]!, near: 1 }; };
/** The cloth alone, as it hangs. Origin: the middle of its upper edge, so turn it about x to let it come down */
export const awningCloth = (c: Green, o: { seed: number; wide: number; cloth?: AwningCloth; reach?: number }): void => awning(c, awningOf(o));
/** The awning that has been pulled down: one pole snapped, the other still up at the side, the cloth in folds on the ground from the wall to where its poles stood.
 *  Origin as the awning's: the middle of its upper edge, `high` over the ground. The cloth lies under .35 m */
export function awningDown(s: Shape, c: Green, o: { seed: number; wide: number; high: number; cloth?: AwningCloth; reach?: number }): void {
  const q = awningOf(o), r = dice(o.seed * 13 + 8), W = q.wide, D = q.out, y0 = -o.high, few = !!least(s), side = o.seed % 2 ? 1 : -1, POLE = dyed([.15, .11, .075], { wet: .3, grime: .9 }), a = r() * 6, b = r() * 6, IN = .002, CELL = { red: [0, 0], teal: [.5, 0], rose: [0, .5] }[q.cloth] as [number, number];
  // folds: ridges that wander and fork, higher where the bar and the broken pole lie under it, flat where it has been trodden
  const ridge = (x: number, k: number): number => { const v = 1 - Math.abs(Math.sin(x)); return v ** k; };
  const high = (x: number, z: number): number => { const X = x + .22 * Math.sin(z * 2.3 + a), Z = z + .18 * Math.sin(x * 1.9 + b), bar = Math.exp(-(((z - D * .82 + x * .12 * side) / .13) ** 2)) * .1, pole = Math.exp(-(((x - side * W * .16 - (z - D * .5) * .55 * side) / .1) ** 2)) * .16 * Math.max(0, 1 - Math.abs(z - D * .52) / 1.1), trod = Math.min(1, Math.hypot(x + side * W * .22, z - D * .45) / .55); return .012 + bar + pole + (.075 * ridge(X * 2.7 + Z * .8, 3) + .05 * ridge(X * 1.1 - Z * 3.1 + 1.3, 4) + .022 * ridge(X * 6.1 + Z * 2.7, 2)) * (.15 + .85 * trod); };
  const cols = few ? 16 : 44, rows = few ? 10 : 26, at = (u: number, v: number): V3 => { const x = (u - .5) * W * (1 + .06 * Math.sin(v * 5 + a)) + .1 * Math.sin(v * 3.4 + b) * (.4 + .6 * v), z = .12 + (D + .25) * v + .13 * Math.sin(u * 6 + a) * v - .1 * Math.cos(u * 3 + b) * (1 - v), corner = Math.max(0, 1 - Math.hypot((u - (side > 0 ? 0 : 1)) * 2.4, v * 3)); return [x, y0 + high(x, z) + corner ** 1.6 * (o.high - .1), z * (1 - corner * .9)]; };
  const tone = between(r, .8, .98), beat = r(), piece = r(), e = .012, ids: number[][] = []; for (let j = 0; j <= rows; j++) ids.push(Array.from({ length: cols + 1 }, (_, i) => { const u = i / cols, v = j / rows, P = at(u, v), A = at(u - e, v), B = at(u + e, v), C = at(u, v - e), F = at(u, v + e), d = [0, 1, 2].map((k) => B[k]! - A[k]!), f = [0, 1, 2].map((k) => F[k]! - C[k]!), n: V3 = [f[1]! * d[2]! - f[2]! * d[1]!, f[2]! * d[0]! - f[0]! * d[2]!, f[0]! * d[1]! - f[1]! * d[0]!], l = Math.hypot(...n) || 1, open = Math.min(1, Math.max(.4, .55 + (P[1] - y0) * 3)), wet = tone * (.72 + .28 * open);
    return c.point(P, [n[0] / l, n[1] / l, n[2] / l], CELL[0] + (IN + u * (1 - 2 * IN)) * .5, 1 - (CELL[1] + (IN + v * (1 - 2 * IN)) * .5), [wet, wet, wet], open, 0, beat, 1, piece); }));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = ids[j]![i]!, l = ids[j]![i + 1]!, m = ids[j + 1]![i]!, n = ids[j + 1]![i + 1]!; c.tri(k, m, n); c.tri(k, n, l); }
  // the pipe at the wall with rags of rope, a pole that still stands askew, the stump of the other and its long piece on the ground
  s.tube([[-W / 2 - .08, -.05, .05], [W / 2 + .08, -.05, .05]], .028, POLE, 5, true); if (!few) for (let i = 0; i < 5; i++) { const x = (i / 4 - .5) * W * .9; wire(s, [x, -.06, .06], [x + between(r, -.05, .05), -between(r, .15, .4), .07], 0, .006, dyed([.36, .3, .2]), 2); }
  for (const e2 of [-1, 1]) { const x = e2 * W * .49, z = D - .05, foot: V3 = [x, y0, z]; s.box([x - .11, y0, z - .12], [x + .11, y0 + .13, z + .12], dyed([.3, .29, .27]), { bevel: .02, skip: 'y' }); if (e2 === side) { s.tube([foot, [x + .02, y0 + .52, z - .03]], .031, POLE, 6); if (!few) for (let i = 0; i < 4; i++) { const g = i * 1.6; s.tube([[x + .02 + Math.cos(g) * .018, y0 + .5, z - .03 + Math.sin(g) * .018], [x + .03 + Math.cos(g) * .012, y0 + .58 + (i % 2) * .07, z - .03 + Math.sin(g) * .012]], .009, BARE_WOOD, 3, true); } } else s.tube([foot, [x - e2 * .1, y0 + 1.1, z - .1], [x - e2 * .24, y0 + 2.05, z - .26]], .031, POLE, 6, true); }
  s.tube([[side * W * .16 + .62 * side, y0 + .05, D * .52 + 1.05], [side * W * .16 - .5 * side, y0 + .1, D * .52 - .95]], .031, POLE, 6, true); s.tube([[-W * .54, y0 + .05, D * .82 + W * .065 * side], [W * .54, y0 + .05, D * .82 - W * .065 * side]], .028, POLE, 6, true);
}

/** the board on a lamp post: its middle, and its size */
export const LAMP_POST = { board: [0, 1.9, .081] as V3, wide: .5, tall: .7 } as const;
/** A lamp post of the market with its key box: a coin and a key buy an hour of light. Origin: its foot. 3.5 m high; the lamp hangs over +z */
export function lampPost(s: Shape, o: { seed: number; lit: boolean }): void {
  const r = dice(o.seed * 41 + 2), few = !!least(s), IRON = painted([.045, .085, .065], { wet: .6 }), WORN = dye(IRON, 1.7), n = few ? 7 : 14, a = between(r, -1.2, 1.2);
  turned(s, [0, 0, 0], [[.17, 0], [.17, .05], [.15, .07], [.135, .1], [.14, .34], [.115, .4], [.12, .43], [.09, .47], [.066, .52], [.058, 1.02], [.07, 1.04], [.07, 1.07], [.055, 1.1], [.044, 2.9], [.06, 2.93], [.06, 2.97], [.038, 3], [.03, 3.42], [.05, 3.45], [.035, 3.5], [0, 3.53]], IRON, n, { paints: Array.from({ length: 20 }, (_, i) => i === 8 || i === 9 ? WORN : IRON) });
  if (!few) for (let i = 0; i < 8; i++) { const g = i / 8 * 6.283; s.tube([[Math.cos(g) * .137, .11, Math.sin(g) * .137], [Math.cos(g) * .142, .33, Math.sin(g) * .142]], .011, IRON, 4); }
  // the arm with its scroll, the enamel shade, the bulb
  s.tube([[0, 3.02, 0], [0, 3.2, .12], [0, 3.3, .34], [0, 3.28, .56], [0, 3.17, .63]], .019, IRON, few ? 4 : 7, true); s.tube(Array.from({ length: few ? 5 : 12 }, (_, i, k = few ? 4 : 11): V3 => { const g = i / k * 5.2, q = .1 * (1 - i / k * .7); return [0, 3.08 + Math.sin(g) * q, .19 - Math.cos(g) * q]; }), .009, IRON, 4);
  const SHADE = plain([.035, .11, .075], { wet: .9, grime: .8 }), INNER = o.lit ? plain([.95, .72, .46], { glow: .012 }) : plain([.36, .34, .3], { wet: .5 }); turned(s, [0, 2.93, .63], [[.225, 0], [.235, .008], [.19, .07], [.07, .16], [.045, .24], [0, .25]], SHADE, few ? 8 : 18); turned(s, [0, 2.93, .63], [[0, .15], [.065, .14], [.185, .055], [.223, .004]], INNER, few ? 8 : 18);
  turned(s, [0, 2.9, .63], [[0, 0], [.03, .008], [.045, .04], [.035, .08], [.018, .12]], o.lit ? plain([1, .72, .4], { glow: .6 }) : plain([.42, .4, .34], { wet: .9 }), few ? 5 : 10); if (o.lit) s.lamp({ at: [0, 2.74, .66], colour: [1, .7, .4], power: 26, reach: 8, kind: 'lamp' });
  // the box: enamel plate, slot, keyhole and the key on its chain, worn round the keyhole by eighty years of thumbs
  worn(s, [-.095, 1.2, .045], [.095, 1.5, .145], painted([.32, .045, .03], { wet: .6 }), RUB, .008); for (const y of [1.24, 1.44]) s.tube([[-.06, y, .05], [-.06, y, -.055], [.06, y, -.055], [.06, y, .05]], .008, STEEL, 4); if (few) return;
  s.box([-.07, 1.4, .1452], [.07, 1.475, .148], plain([.62, .6, .52], { wet: .8 }), { skip: 'z' }); for (let i = 0; i < 3; i++) s.box([-.05, 1.413 + i * .019, .1481], [.02 + (i % 2) * .03, 1.42 + i * .019, .1484], BLACK, { skip: 'z' }); s.box([-.055, 1.345, .1455], [-.015, 1.357, .1475], BLACK, { skip: 'z' });
  s.tube([[.03, 1.3, .143], [.03, 1.3, .153]], .026, RUB, 12, true); s.tube([[.03, 1.3, .15], [.03, 1.3, .185]], .0055, BRASS, 6, true); s.tube(Array.from({ length: 9 }, (_, i): V3 => [.03 + Math.cos(i / 8 * 6.283) * .017, 1.3 + Math.sin(i / 8 * 6.283) * .017, .2]), .0045, BRASS, 5); wire(s, [.03, 1.283, .2], [.09, 1.22, .15], .06, .0025, INOX, 8);
  // cable tied to the post, and a steel plate at eye height for the board that says what light costs
  worn(s, [-LAMP_POST.wide / 2 - .015, LAMP_POST.board[1] - LAMP_POST.tall / 2 - .015, .066], [LAMP_POST.wide / 2 + .015, LAMP_POST.board[1] + LAMP_POST.tall / 2 + .015, .078], painted([.04, .075, .06], { wet: .6, grime: .8 }), RUB, .004, 'z');
  s.tube([[a > 0 ? .06 : -.06, 1.5, .03], [a > 0 ? .05 : -.05, 2.2, .02], [a > 0 ? .045 : -.045, 2.95, .03]], .008, BLACK, 4); for (const y of [1.75, 2.35]) turned(s, [0, y, 0], [[.062, 0], [.062, .018]], WORN_INOX, 10);
}

/** The steel grille over a stair. Origin: the lower middle, shut. It comes down as one piece: move it by its height */
export function grille(s: Shape, o: { seed: number; wide: number; high: number }): void {
  const r = dice(o.seed * 7 + 3), W = o.wide / 2, H = o.high, few = !!least(s), BAR = p('metal-flaking', [.6, .62, .64], { wet: .6, grime: .8 }), n = Math.round(o.wide / .13);
  worn(s, [-W, 0, -.045], [W, .13, .045], BAR, RUB, .01); s.box([-W, -.012, -.03], [W, 0, .03], plain([.02, .02, .021], { wet: .4 }), { skip: 'Y' });
  for (let i = 1; i < n; i++) { const x = -W + o.wide * i / n + (r() < .04 ? .012 : 0); if (few) s.box([x - .012, .13, -.012], [x + .012, H, .012], BAR, { skip: 'yY' }); else s.tube([[x, .13, 0], [x, H * .5, r() < .06 ? .02 : 0], [x, H, 0]], .0125, BAR, 6); }
  for (let y = .62; y < H - .1; y += .56) for (const z of [-1, 1]) s.box([-W, y, z * .02 - .006], [W, y + .045, z * .02 + .006], dye(BAR, .85), few ? {} : { bevel: .003 }); worn(s, [-W, H - .09, -.04], [W, H, .04], BAR, RUB, .008);
  // the lock in the middle, and yellow and black where heads hit it
  s.box([-.12, .13, -.03], [.12, .36, .045], STEEL, { bevel: .01 }); s.tube([[0, .27, .045], [0, .27, .055]], .02, BRASS, 8, true); for (let i = 0, m = Math.round(o.wide / .22); i < m; i++) { const x = -W + (i + .1) * o.wide / m; s.quad([x, .025, .0465], [x + .1, .025, .0465], [x + .145, .105, .0465], [x + .045, .105, .0465], plain([.6, .36, .02], { wet: .5, grime: .9 })); }
}
/** What the grille runs in: a channel at each side and a box over it that hides it while it is up. The same origin and options */
export function grilleFrame(s: Shape, o: { seed: number; wide: number; high: number }): void {
  const W = o.wide / 2, H = o.high, STEEL2 = p('metal-flaking', [.5, .52, .54], { wet: .5, grime: 1 }); for (const a of [-1, 1]) { for (const z of [-.085, .055]) worn(s, [Math.min(a * (W - .04), a * (W + .1)), 0, z], [Math.max(a * (W - .04), a * (W + .1)), H + .1, z + .03], STEEL2, RUB, .005); s.box([Math.min(a * (W + .06), a * (W + .1)), 0, -.055], [Math.max(a * (W + .06), a * (W + .1)), H + .1, .055], dye(STEEL2, .6)); for (let y = .3; y < H; y += .7) turned(s, [a * (W + .03), y, .084], [[.014, 0], [0, .001]], RUB, 6); }
  worn(s, [-W - .16, H + .02, -.17], [W + .16, H + .5, .17], p('metal-sheet', [.6, .6, .62], { wet: .5, grime: 1 }), RUB, .012); for (const a of [-1, 1]) s.box([a * W * .7 - .05, H + .5, -.12], [a * W * .7 + .05, H + .62, .12], STEEL2);
}

/** The market's great sign: the steel tray for its two faces, 夜 on the left and 市 on the right (1.6 x 1.6 m each, whoever draws them puts them at `signFaces`), 3.4 m wide.
 *  Origin: its lower middle. `down`: as it lies in the wreck, its face to the sky and a little to the street, broken in the middle */
const SIGN = { face: 1.6, half: 1.7, deep: .13 } as const;
const lies = (a: number): { at: V3; turn: number; lean: THREE.Quaternion } => ({ at: [a * .05, a < 0 ? .3 : .2, .06], turn: a * 5, lean: lean(-70 + a * 6, a < 0 ? 8 : -6) });
/** where the middle of each face is, and how it is turned; a face looks along +z */
export function signFaces(down = false): { char: '夜' | '市'; at: THREE.Matrix4; size: number }[] {
  return ([['夜', -1], ['市', 1]] as const).map(([char, a]) => { const m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1); if (down) { const q = lies(a); m.compose(new THREE.Vector3(...q.at), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), q.turn * Math.PI / 180).multiply(q.lean), one); } return { char, at: m.multiply(new THREE.Matrix4().makeTranslation(a * SIGN.half / 2, .85, SIGN.deep + .004)), size: SIGN.face }; });
}
export function marketSign(s: Shape, o: { seed: number; down?: boolean }): void {
  const r = dice(o.seed * 3 + 1), H = 1.7, d = SIGN.deep, few = !!least(s), TRAY = p('metal-flaking', [.42, .34, .33], { wet: .8, grime: .8 }), RIM = painted([.3, .03, .025], { wet: .8 });
  for (const a of [-1, 1]) { const x0 = Math.min(0, a * SIGN.half), x1 = Math.max(0, a * SIGN.half), draw = (): void => { s.box([x0, 0, -d], [x1, H, d], TRAY, { bevel: .012 }); // the tray, its red rim standing over the faces, ribs on its back
      for (const [lo, hi] of [[[x0, 0, d], [x1, .045, d + .07]], [[x0, H - .045, d], [x1, H, d + .07]], [[a < 0 ? x0 : x1 - .045, .045, d], [a < 0 ? x0 + .045 : x1, H - .045, d + .07]]] as [V3, V3][]) worn(s, lo, hi, RIM, RUB, .008); if (!few) for (const y of [.35, 1.35]) s.box([x0 + .05, y - .03, -d - .05], [x1 - .05, y + .03, -d], STEEL, { bevel: .005 }); };
    if (o.down) { const q = lies(a); s.at(q.at, q.turn, draw, q.lean); } else draw(); }
  if (!o.down) { for (const x of [-1.25, 0, 1.25]) for (const z of [-.1, .1]) s.tube([[x, H - .02, z], [x * .96, 2.6, z * .4]], .012, STEEL, 5); return; } if (few) return;
  // torn brackets and cable, and the glass that broke
  for (const x of [-1.35, -.2, .9]) s.tube([[x, .7, -1.5], [x + between(r, -.08, .08), .92, -1.68], [x + between(r, -.2, .2), .98, -1.92]], .016, STEEL, 5, true); wire(s, [-.1, .4, .1], [between(r, .5, 1.2), .02, 1.9], -.1, .013, BLACK, 12);
  for (let k = 0; k < 3; k++) shard(s, [between(r, -1.4, -.3), .004, between(r, .75, 1.2)], between(r, .05, .1), dye(RED_GLASS, between(r, .5, .8)), r); for (let k = 0; k < 6; k++) bent(s, [between(r, -1.5, -.2), .014, between(r, .75, 1.35)], r);
}

/** back and belly */
const FISH: readonly (readonly [RGB, RGB])[] = [[[.16, .17, .15], [.5, .48, .42]], [[.42, .09, .03], [.62, .36, .22]], [[.08, .1, .12], [.36, .37, .36]]];
/** one fish, its nose to +x, about 26 cm long, on its side if `flat` */
function fish(s: Shape, size: number, paint: Paint, belly: Paint, flat = false): void {
  const n = least(s) ? 5 : 8, ring: readonly (readonly [number, number, number])[] = [[.5, .01, .008], [.42, .06, .035], [.25, .115, .055], [.02, .125, .055], [-.22, .075, .03], [-.36, .032, .012]], put = (x: number, y: number, z: number): V3 => flat ? [x * size, z * size + .055 * size, -y * size] : [x * size, y * size, z * size], ids: number[][] = [];
  for (const [x, h, w] of ring) ids.push(Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 6.283, c = Math.cos(a), t = Math.sin(a), l = Math.hypot(c / h, t / w), q: V3 = [0, c / h / l, t / w / l]; return s.point(put(x, c * h, t * w), flat ? [0, q[2], -q[1]] : q, x, a * .1, c < -.35 ? belly : paint); }));
  for (let j = 0; j + 1 < ring.length; j++) for (let i = 0; i < n; i++) { const a = ids[j]![i]!, b = ids[j]![i + 1]!, c = ids[j + 1]![i]!, d = ids[j + 1]![i + 1]!; s.tri(a, d, b); s.tri(a, c, d); }
  for (const f of [1, -1]) { const N: V3 = flat ? [0, f, 0] : [0, 0, f], fin = (q: readonly (readonly [number, number])[]): void => { const k = q.map(([x, y]) => s.point(put(x, y, f * .003), N, x, y, belly)); for (let i = 1; i + 1 < k.length; i++) if (f > 0 !== flat) s.tri(k[0]!, k[i + 1]!, k[i]!); else s.tri(k[0]!, k[i]!, k[i + 1]!); }; fin([[-.34, 0], [-.54, .13], [-.48, 0], [-.54, -.13]].reverse() as [number, number][]); fin([[.12, .12], [-.2, .08], [-.08, .19]].reverse() as [number, number][]); }
}
/** The fish tank on its steel stand, 1.8 x .75 m and 1.45 high. Origin: the middle of its back, on the ground. Its front is left open: clear glass shows only at its edges.
 *  `down`: burst, empty, its water and its fish on the ground before it, within 1.4 m of the wall */
export function fishTank(s: Shape, o: { seed: number; down?: boolean; lit: boolean }): void {
  const r = dice(o.seed * 19 + 6), W = .9, D = .75, y0 = .55, H = 1.4, few = !!least(s), k = o.lit && !o.down ? 1 : .3, IN = (v: number): Paint => plain([.05 * v * k, .3 * v * k, .3 * v * k], { wet: .8, glow: o.lit && !o.down ? .006 * v : 0 }), KINDS = FISH;
  for (const x of [-W + .03, W - .07]) for (const z of [.03, D - .07]) s.box([x, 0, z], [x + .04, y0 - .05, z + .04], STEEL, { bevel: .004, skip: 'yY' }); worn(s, [-W, y0 - .05, 0], [W, y0, D], STEEL, RUB, .006); s.box([-W + .05, .16, .05], [W - .05, .18, D - .05], WORN_INOX);
  // the water's box from inside: back, sides and floor; dark at the bottom, and light under the lamp
  const back = (y1: number, y2: number, a: number, b: number): void => { s.quad([-W + .02, y1, .02], [W - .02, y1, .02], [W - .02, y2, .02], [-W + .02, y2, .02], IN((a + b) / 2)); for (const e of [-1, 1]) { const x = e * (W - .02), q: V3[] = [[x, y1, .02], [x, y1, D - .02], [x, y2, D - .02], [x, y2, .02]]; if (e > 0) q.reverse(); s.quad(q[0]!, q[1]!, q[2]!, q[3]!, IN((a + b) / 2 * .8), { normal: [-e, 0, 0] }); } }; for (let i = 0; i < 5; i++) back(y0 + .004 + (H - .1 - y0) * i / 5, y0 + .004 + (H - .1 - y0) * (i + 1) / 5, .35 + i * .13, .48 + i * .13);
  s.quad([-W + .02, y0 + .012, D - .02], [W - .02, y0 + .012, D - .02], [W - .02, y0 + .012, .02], [-W + .02, y0 + .012, .02], plain([.12 * k, .13 * k, .1 * k], { wet: .9 }));
  for (const x of [-W + .012, W - .012]) for (const z of [.012, D - .012]) s.box([x - .013, y0, z - .013], [x + .013, H, z + .013], WORN_INOX, { bevel: .003 }); for (const z of [.012, D - .012]) for (const y of [y0 + .012, H]) s.box([-W, y - .014, z - .014], [W, y + .014, z + .014], WORN_INOX, { bevel: .003 }); for (const x of [-W + .012, W - .012]) for (const y of [y0 + .012, H]) s.box([x - .014, y - .014, 0], [x + .014, y + .014, D], WORN_INOX, { bevel: .003 });
  if (!o.down) {
    s.quad([-W + .02, H - .1, D - .02], [W - .02, H - .1, D - .02], [W - .02, H - .1, .02], [-W + .02, H - .1, .02], plain([.05 * k, .2 * k, .2 * k], { wet: 1 })); for (let i = 0; i < 11; i++) { const [a, b] = KINDS[Math.floor(r() * 3)]!; s.at([between(r, -W + .22, W - .22), between(r, y0 + .12, H - .22), between(r, .16, D - .13)], r() < .5 ? between(r, -25, 25) : between(r, 155, 205), () => fish(s, between(r, .22, .33), plain([a[0] * k, a[1] * k, a[2] * k], { wet: .6 }), plain([b[0] * k, b[1] * k, b[2] * k], { wet: .6 }))); }
    s.box([-W + .1, H + .05, .28], [W - .1, H + .1, .42], DARK, { bevel: .01 }); s.tube([[-W + .15, H + .035, .35], [W - .15, H + .035, .35]], .014, o.lit ? plain([.8, 1, .95], { glow: .4 }) : plain([.4, .42, .4]), 7); if (o.lit) s.lamp({ at: [0, 1.2, D + .25], colour: [.55, 1, .95], power: 9, reach: 4, kind: 'lamp' });
    wire(s, [W - .2, H + .1, .1], [W - .24, y0 + .05, .1], 0, .006, plain([.5, .55, .55], { wet: .8 }), 3); if (!few) for (let i = 0; i < 16; i++) ball(s, [W - .24 + between(r, -.03, .03), y0 + .08 + i * .046, .1 + between(r, -.03, .03)], between(r, .004, .009), plain([.5, .7, .7], { wet: 1 }), 5); return;
  }
  // jagged glass left in the frame, a hand of water in the bottom, the lamp hanging by its wire
  s.quad([-W + .02, y0 + .06, D - .02], [W - .02, y0 + .06, D - .02], [W - .02, y0 + .06, .02], [-W + .02, y0 + .06, .02], WET); for (const [x0, x1, y, d] of [[-W + .02, W - .02, y0 + .02, 1], [-W + .02, W - .02, H - .02, -1]] as const) { const n = few ? 5 : 11, at = Array.from({ length: n + 1 }, (_, i) => x0 + (x1 - x0) * (i + (i && i < n ? between(r, -.45, .45) : 0)) / n); for (let i = 0; i < n; i++) { const edge = Math.min(i, n - 1 - i), a = at[i]!, b = at[i + 1]!, t = (edge < 1 ? between(r, .25, .42) : edge < 2 ? between(r, .1, .2) : r() < .35 ? .012 : between(r, .025, .1)) * d, m = edge < 1 ? (i ? b : a) : between(r, a - .03, b + .03); for (const f of [1, -1]) { const z = D - .012 + f * .003, q = [[a, y], [b, y], [m, y + t]].map((v) => s.point([v[0]!, v[1]!, z], [0, 0, f], v[0]!, v[1]!, dye(GLASS, .55))); if (f * d > 0) s.tri(q[0]!, q[1]!, q[2]!); else s.tri(q[0]!, q[2]!, q[1]!); } } }
  s.at([-W + .2, H - .2, D - .1], 12, () => { s.box([0, -.03, -.05], [1.4, .02, .05], DARK, { bevel: .01 }); s.tube([[.05, -.045, 0], [1.35, -.045, 0]], .014, plain([.4, .42, .4], { wet: .8 }), 6); }, lean(0, -24)); puddle(s, .05, D + .1, 2.3, 1.25, r);
  for (let i = 0; i < 8; i++) { const [a, b] = KINDS[Math.floor(r() * 3)]!; s.at([between(r, -.85, .9), .006, between(r, D - .15, 1.28)], between(r, 0, 360), () => fish(s, between(r, .22, .32), plain(a, { wet: 1 }), plain(b, { wet: 1 }), true)); } for (let i = 0; i < (few ? 6 : 34); i++) shard(s, [between(r, -W, W), .005, between(r, D - .1, 1.35)], between(r, .04, .16), dye(GLASS, between(r, .5, 1.3)), r);
}

/** Canvas hose, half wound up. Origin: the middle of its coil; its end lies `long` metres to +x */
export function hose(s: Shape, o: { seed: number; long: number }): void {
  const r = dice(o.seed * 11 + 7), few = !!least(s), turns = 4, n = few ? 26 : 74, m = Math.round(n * .68), a = r() * 6, line = Array.from({ length: n + 1 }, (_, i): V3 => { if (i <= m) { const t = i / m, g = t * turns * 6.283, q = .2 + .19 * t + .012 * Math.sin(g * 3 + a); return [Math.cos(g) * q, .026 + .03 * (.5 + .5 * Math.sin(g * 1.37 + a)) * (1 - t), Math.sin(g) * q]; } const t = (i - m) / (n - m); return [.39 + t * (o.long - .39), .026, Math.sin(t * 9 + a * .2) * .16 * Math.sin(t * Math.PI) + t * t * .2]; });
  s.tube(line, .026, dyed([.34, .29, .19], { wet: .7, grime: 1 }), few ? 4 : 7); const e = line[n]!, f = line[n - 1]!, l = Math.hypot(e[0] - f[0], e[2] - f[2]) || 1, d = [(e[0] - f[0]) / l, (e[2] - f[2]) / l] as const, at = (q: number): V3 => [e[0] + d[0] * q, .03, e[2] + d[1] * q]; s.tube([at(-.02), at(.05)], .034, BRASS, 10, true); s.tube([at(.05), at(.09)], .026, BRASS, 10); s.tube([at(.09), at(.3)], .019, BRASS, 10, true); s.tube([at(.29), at(.31)], .025, RUB, 10, true);
}

/** A shop shut for the night: its roller shutter in a hole of the wall */
export const shutter = (s: Shape, o: { seed: number; wide: number; high: number }): void => rolled(s, dice(o.seed * 5 + 3), o.wide / 2, o.high);
