// The market's goods (row L12): heaps of fruit, leaves and fish, whole melons and hands of bananas. A heap is one skin that follows a
// painted heap (goods.webp) up and down by its own heights (goods.json), so 40 oranges cost 400 triangles and not 4,000. All goods of
// a street go into one `Green`: one mesh, one draw.
//
//   const goods = new Green(); goods.at(where, turn, () => heap(goods, 'oranges', { seed, wide: .9, deep: .45, near: 2 }));
//   const paint = goodsMaterial(await goodsSheets()); add(goods.build(), paint);
import * as THREE from 'three/webgpu';
import { attribute, dFdx, dFdy, float, length, mix, normalGeometry, normalize, positionView, smoothstep, texture, transformNormalToView, uv, vec3 } from '../tsl';
import type { V3 } from '../parts/shape';
import { dice } from '../stand/street';
import { between } from '../things/make';
import type { Green, Near, RGB } from './green';
import form from './goods.json';
import formUrl from './goods-form.webp';
import paintUrl from './goods.webp';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export type Heaped = 'oranges' | 'tomatoes' | 'mangoes' | 'greens' | 'garlic' | 'limes' | 'fish';
interface Kind { at: number[]; high: number; form: number }
const KINDS = form.kinds as unknown as Record<Heaped | 'melon', Kind>, N0 = form.n, SIDE = form.side, HIGH = form.out.map((t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)));
/** how high the painted heap stands at (x, y) metres of its square, 0 to 1 */
const heightOf = (k: Kind, x: number, y: number): number => { const h = HIGH[k.form]!, a = x / SIDE * N0 - .5, b = y / SIDE * N0 - .5, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, at = (p: number, q: number): number => h[((q % N0) + N0) % N0 * N0 + ((p % N0) + N0) % N0]! / 240; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g; };
/** a place on the sheet, kept off its neighbours' paint */
const spot = (k: Kind, x: number, y: number): readonly [number, number] => { const e = .004, u = Math.min(1 - e, Math.max(e, x / SIDE)), v = Math.min(1 - e, Math.max(e, y / SIDE)); return [k.at[0]! + u / 4, k.at[1]! + v / 2]; };
const WHITE: RGB = [1, 1, 1];

export interface Heap { seed: number; wide: number; deep: number; /** 2 at a hand's reach: a corner every 2.6 cm. 1 across a street, 0 beyond 15 m */ near: Near; /** how high it is heaped in its middle, .09 m if left out */ high?: number; /** round, as in a basket */ round?: boolean; tint?: RGB }
/** A heap with the middle of its foot at the origin. It rises from its rim, so it may stand on a tray, in a crate or in a basket. */
export function heap(c: Green, of: Heaped, o: Heap): void {
  const k = KINDS[of], r = dice(o.seed * 97 + 13), step = [.13, .05, .026][o.near]!, W = o.wide, D = o.deep, up = o.high ?? .09, own = o.near ? k.high : k.high * .6, sx = r() * SIDE, sy = r() * SIDE, tint = o.tint ?? WHITE;
  // along each side: the rows of corners, with two at one place wherever the painted square begins again
  const stops = (long: number, from: number): { at: number; on: number }[][] => { const n = Math.max(2, Math.round(long / step)), xs = Array.from({ length: n + 1 }, (_, i) => i / n * long), cuts: number[] = []; for (let e = SIDE - from; e < long; e += SIDE) if (e > 1e-4) cuts.push(e); const out: { at: number; on: number }[][] = []; let lo = 0; for (const hi of [...cuts, long]) { const base = Math.floor((from + (lo + hi) / 2) / SIDE) * SIDE; out.push([lo, ...xs.filter((x) => x > lo + step * .3 && x < hi - step * .3), hi].map((at) => ({ at, on: from + at - base }))); lo = hi; } return out; };
  const rim = Math.min(.07, W * .2, D * .2);
  const place = (x: number, y: number): V3 => {
    const a = x / W * 2 - 1, b = y / D * 2 - 1, edge = Math.min(1, Math.min(x, W - x, y, D - y) / rim), mound = (1 - a * a) * (1 - b * b), e = edge * (2 - edge), h = up * (.25 + .75 * mound) * e + (heightOf(k, sx + x, sy + y) - .35 * (1 - e)) * own;
    const [p, q] = o.round ? [a * Math.sqrt(1 - b * b / 2), b * Math.sqrt(1 - a * a / 2)] : [a, b]; return [p * W / 2, Math.max(0, h * (.35 + .65 * e)), -q * D / 2];
  };
  const facing = (x: number, y: number): V3 => { const d = step * .7, a = place(Math.max(0, x - d), y), b = place(Math.min(W, x + d), y), e = place(x, Math.max(0, y - d)), f = place(x, Math.min(D, y + d)), p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, q = [f[0] - e[0], f[1] - e[1], f[2] - e[2]] as const, n: V3 = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n) || 1; return n[1] < 0 ? [-n[0] / l, -n[1] / l, -n[2] / l] : [n[0] / l, n[1] / l, n[2] / l]; };
  for (const xs of stops(W, sx)) for (const ys of stops(D, sy)) { let was: number[] | null = null; for (const y of ys) { const now = xs.map((x) => { const [u, v] = spot(k, x.on, y.on), edge = Math.min(x.at, W - x.at, y.at, D - y.at) / rim; return c.point(place(x.at, y.at), facing(x.at, y.at), u, v, tint, .55 + .45 * Math.min(1, edge), 0, 0); }); if (was) for (let i = 0; i < now.length - 1; i++) { c.tri(was[i]!, was[i + 1]!, now[i + 1]!); c.tri(was[i]!, now[i + 1]!, now[i]!); } was = now; } }
}

/** One melon that lies on the ground of the heap, `long` from end to end */
export function melon(c: Green, o: { seed: number; long: number; near: Near }): void {
  const k = KINDS.melon, r = dice(o.seed * 71 + 5), n = [6, 9, 16][o.near]!, m = [3, 5, 9][o.near]!, q = o.long / 2 * between(r, .74, .86), L = o.long / 2, roll = r() * 6.28, g = between(r, .72, 1), tint: RGB = [g * between(r, .7, .95), g, g * .8], twist = between(r, -.15, .15), rows: number[][] = [];
  for (let j = 0; j <= m; j++) { const a = (j / m - .5) * Math.PI, w = Math.cos(a), x = Math.sin(a); rows.push(Array.from({ length: n + 1 }, (_, i) => { const b = i / n * 6.2832 + roll + x * twist, [u, v] = spot(k, i / n * SIDE, (.03 + j / m * .94) * SIDE), y = Math.sin(b), z = Math.cos(b), N1: V3 = [x / L * q, w * y, w * z], l = Math.hypot(...N1); return c.point([x * L, q + w * y * q, w * z * q], [N1[0] / l, N1[1] / l, N1[2] / l], u, v, tint, .6 + .4 * Math.min(1, Math.max(0, w * y + .6)), 0, 0, 0, 1); })); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = rows[j]!, b = rows[j + 1]!; if (j) c.tri(a[i]!, b[i + 1]!, a[i + 1]!); if (j < m - 1) c.tri(a[i]!, b[i]!, b[i + 1]!); }
  // the dry stalk
  if (o.near) c.stem([[L * .97, q, 0], [L + .025, q + .012, .004], [L + .04, q + .035, .012]], .006, [.7, .55, .3], { sides: 4, open: 1 });
}

/** Bananas from a hook at the origin, .42 m down: two or three hands on one stalk, their tips bent up and brown. */
export function bananas(c: Green, o: { seed: number; near: Near }): void {
  const r = dice(o.seed * 41 + 3), hands = o.near === 2 ? 3 : 2, sides = o.near === 2 ? 5 : 4, steps = [2, 3, 6][o.near]!, ripe = between(r, .85, 1.1);
  c.stem([[0, 0, 0], [.004, -.1, 0], [0, -.3, .004]], .013, [.42, .38, .16], { sides: 5, open: .9 });
  for (let h = 0; h < hands; h++) { const n = o.near ? 8 : 5; for (let i = 0; i < n; i++) { const a = (i + between(r, -.2, .2)) / n * 6.283 + h * .5, L = between(r, .17, .21), bend = between(r, .8, 1.15), y0 = -.09 - h * .075, out = (t: number): number => .012 + Math.sin(Math.min(1, t * 1.15) * 1.7) * .062 * bend, y = (t: number): number => y0 + .02 * Math.sin(t * 3) - t * L, P = (t: number): V3 => [Math.cos(a) * out(t), y(t), Math.sin(a) * out(t)], rows: number[][] = [];
      for (let j = 0; j <= steps; j++) { const t = j / steps, p = P(t), q = .0175 * Math.min(1, .38 + Math.sin(Math.min(1, t * 1.02) * Math.PI) ** .55 * .75) * (j === steps ? .4 : 1), tip = t > .93 || t < .04, spots = .92 + r() * .12, tint: RGB = tip ? [.3, .2, .07] : [1.18 * ripe * spots, .86 * ripe * spots + (t < .25 ? .06 : 0), .12]; rows.push(Array.from({ length: sides }, (_, s) => { const b = s / sides * 6.283, x = Math.cos(b), z = Math.sin(b), n1: V3 = [Math.cos(a) * x - Math.sin(a) * z, 0, Math.sin(a) * x + Math.cos(a) * z], shade = .8 + .3 * (s % 2); return c.point([p[0] + n1[0] * q, p[1], p[2] + n1[2] * q], n1, PLAIN[0], PLAIN[1], [tint[0] * shade, tint[1] * shade, tint[2] * shade], .55 + .45 * Math.max(0, x), 0, 0, 1); })); }
      for (let j = 0; j < steps; j++) for (let s = 0; s < sides; s++) { const e = (s + 1) % sides; c.tri(rows[j]![s]!, rows[j]![e]!, rows[j + 1]![e]!); c.tri(rows[j]![s]!, rows[j + 1]![e]!, rows[j + 1]![s]!); } } }
}
/** a point in the melon's pale rind, for what has no picture of its own: it is told by the attribute `round` and drawn in its tint alone */
const PLAIN: readonly [number, number] = [KINDS.melon.at[0]! + .06, KINDS.melon.at[1]! + .25];

export async function goodsSheets(): Promise<{ paint: THREE.Texture; form: THREE.Texture }> { const load = async (url: string, colour: boolean): Promise<THREE.Texture> => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; }; const [paint, shape] = await Promise.all([load(paintUrl, true), load(formUrl, false)]); return { paint, form: shape }; }
/** `calm`, 0 to 1: colours held back, as for leaves. `plain`: the shape alone, in chalk */
export function goodsMaterial(sheets: { paint: THREE.Texture; form: THREE.Texture }, o: { calm?: number; plain?: boolean } = {}): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial(), st: N = uv(), P: N = positionView, tint: N = attribute('aTint', 'vec4'), bare: N = attribute('aWind', 'vec4').z, shape: N = texture(sheets.form, st), away: N = length(P), c = o.calm ?? 0;
  const own: N = mix(texture(sheets.paint, st).rgb.mul(1.55), vec3(.42), bare).mul(tint.rgb).mul(2), held: N = mix(vec3(own.dot(vec3(.3, .6, .1))), own, 1 - .25 * c).mul(1 - .12 * c);
  mat.name = 'goods'; mat.metalness = 0; mat.colorNode = o.plain ? vec3(.6) : held.mul(1.12); mat.aoNode = tint.a.mul(mix(mix(float(.6), float(1), smoothstep(.1, .6, shape.b)), float(1), bare));
  mat.roughnessNode = mix(mix(float(.72), float(.46), smoothstep(.45, .95, shape.b)), float(.8), smoothstep(6, 18, away)); // (the tops of the fruit shine, far away they would only glitter)
  const slope: N = shape.rg.sub(.5).mul(3.2).mul(bare.oneMinus()).mul(mix(float(.8), float(.35), smoothstep(5, 20, away))), px: N = dFdx(P), py: N = dFdy(P), ux: N = dFdx(st), uy: N = dFdy(st), turn: N = ux.x.mul(uy.y).sub(uy.x.mul(ux.y)).sign(), right: N = normalize(px.mul(uy.y).sub(py.mul(ux.y)).mul(turn).add(vec3(1e-9))), up: N = normalize(py.mul(ux.x).sub(px.mul(uy.x)).mul(turn).add(vec3(1e-9)));
  mat.normalNode = normalize(transformNormalToView(normalGeometry).sub(right.mul(slope.x)).sub(up.mul(slope.y)));
  return mat;
}
