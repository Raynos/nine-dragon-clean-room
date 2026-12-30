// The market's goods (row L12): heaps of fruit, leaves and fish, whole melons and hands of bananas. A heap is one skin that follows a
// painted heap (goods.webp) up and down by its own heights (goods.json), so 40 oranges cost 400 triangles and not 4,000. All goods of
// a street go into one `Green`: one mesh, one draw. Within reach, in the trays of a stall, round fruit lies there one by one (`fruits`).
//
//   const goods = new Green(); goods.at(where, turn, () => heap(goods, 'oranges', { seed, wide: .9, deep: .45, near: 2 }));
//   const paint = goodsMaterial(await goodsSheets()); add(goods.build(), paint);
import * as THREE from 'three/webgpu';
import { sheet } from '../sheet';
import { attribute, dFdx, dFdy, float, length, mix, normalGeometry, normalize, positionView, smoothstep, texture, transformNormalToView, uv, vec3 } from '../tsl';
import type { V3 } from '../parts/shape';
import { dice } from '../stand/street';
import { between, pick } from '../things/make';
import type { Green, Near, RGB } from './green';
import form from './goods.json';
import formUrl from './goods-form.ktx2?url';
import paintUrl from './goods.ktx2?url';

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

/** What is round enough to lie there one by one: its radius (m), its height to its width, its skin, the cheek the sun gave it, its top. In linear light */
const ROUND: Partial<Record<Heaped, { q: number; tall: number; skin: readonly RGB[]; cheek: RGB; top: RGB; tip: number }>> = {
  oranges: { q: .045, tall: .94, skin: [[.94, .3, .008], [.9, .36, .02], [.86, .24, .008]], cheek: [.95, .4, .03], top: [.2, .22, .04], tip: 0 },
  tomatoes: { q: .043, tall: .84, skin: [[.69, .037, .022], [.62, .05, .02], [.72, .09, .025]], cheek: [.75, .14, .03], top: [.09, .2, .03], tip: 0 },
  mangoes: { q: .047, tall: 1, skin: [[.95, .6, .27], [.95, .52, .2], [.85, .62, .26]], cheek: [.84, .2, .12], top: [.3, .2, .06], tip: 0 },
  garlic: { q: .038, tall: .95, skin: [[.72, .64, .5], [.78, .7, .58], [.66, .54, .44]], cheek: [.52, .3, .36], top: [.55, .46, .3], tip: .55 },
  limes: { q: .034, tall: .95, skin: [[.28, .4, .04], [.2, .34, .03], [.38, .44, .06]], cheek: [.42, .45, .08], top: [.12, .16, .03], tip: 0 },
};
/** can it lie in a tray fruit by fruit? Leaves and fish cannot */
export const single = (of: Heaped): boolean => !!ROUND[of];
/** Single fruit for a tray within reach, where a heap of one skin looks swollen: one close layer over a low mound, and under it the painted heap, for what shows between
 *  them. The middle of its foot is the origin, as with `heap`, and it stays inside `wide` and `deep`. 24 triangles each at a hand's reach (`near` 2), else 18. Closed fruit uses 48 triangles at a hand’s reach, else 24.
 *  `slope`: how far its board falls towards +z, m to the metre */
export function fruits(c: Green, of: Heaped, o: Heap & { slope?: number; /** the crease under the fruit shows against a sloping tray */ closed?: boolean }): void {
  const { q, tall, skin, cheek, top, tip: stalk } = ROUND[of]!, r = dice(o.seed * 61 + 7), n = o.near === 2 ? 8 : 6, W = o.wide / 2, D = o.deep / 2, slope = o.slope ?? 0, up0 = o.high ?? .09, k0 = o.closed ? 1.23 : 1.45, lit = (a: RGB, k: number): RGB => [Math.min(2, a[0] * k), Math.min(2, a[1] * k), Math.min(2, a[2] * k)];
  const close = o.closed && o.near === 2;
  const latitudes = close ? [.69, 1.38, 2.12] : o.closed ? [.79, 1.84] : [.78, 1.6];
  const tip = o.closed ? stalk * .36 : stalk;
  const coat = of === 'garlic' ? .05 : of === 'tomatoes' ? .85 : .53;
  let gloss = 0;
  const put = (at: V3, n1: V3, tint: RGB, open: number): number => c.point(at, n1, PLAIN[0], PLAIN[1], tint, open, 0, 0, 1, gloss), mound = (x: number, z: number): number => up0 * (1 - (x / W) ** 2) * (1 - (z / D) ** 2) - z * slope;
  c.at([0, 0, 0], 0, () => heap(c, of, { ...o, near: 0, high: up0, tint: [.62, .56, .5] }), slope ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.atan(slope)) : undefined);
  const one = (x: number, y: number, z: number, s: number, low: number): void => {
    const hue = pick(r, skin), g = between(r, .82, 1.1) * k0, sun = r() * 6.283, lean = [between(r, -.45, .45), between(r, -.45, .45)] as const, up = new THREE.Vector3(lean[0], 1, lean[1]).normalize(), side = new THREE.Vector3(1, 0, 0).addScaledVector(up, -up.x).normalize(), out = new THREE.Vector3().crossVectors(side, up), m = new THREE.Vector3(), w = new THREE.Vector3();
    if (o.closed) gloss = coat * (.85 + .14 * Math.sin(7 * sun));
    const rows = latitudes.map((t, j) => Array.from({ length: n }, (_, i) => {
      const h = (i + j * .5) / n * 6.2832, red = Math.max(0, Math.cos(h - sun)) * between(r, .6, .95); m.copy(side).multiplyScalar(Math.cos(h) * Math.sin(t)).addScaledVector(out, Math.sin(h) * Math.sin(t)).addScaledVector(up, Math.cos(t)); w.copy(m).multiplyScalar(s); w.y *= tall;
      const hidden = j === latitudes.length - 1;
      const groove = close && stalk ? Math.cos(h * 4 + sun) : 0;
      if (groove) w.multiplyScalar(.986 + .032 * groove);
      return put([x + w.x, y + w.y, z + w.z], [m.x, m.y, m.z], lit([0, 1, 2].map((v) => hue[v]! + (cheek[v]! - hue[v]!) * red) as unknown as RGB, g * (hidden ? .5 : j ? .84 : 1) * (1 + .15 * groove)), hidden ? low * .5 : 1); }));
    // The underside shows in the gaps. One dark point closes the fruit
    // at the board and keeps oblique views off the painted skin below.
    const foot = o.closed ? put([x - up.x * s * .84, y - up.y * .84 * s * tall, z - up.z * s * .84], [-up.x, -up.y, -up.z], lit(hue, .29), .32) : -1;
    const peak = put([x + up.x * s * (1 + tip) * .97, y + up.y * s * tall * (tip ? 1 + tip : .95), z + up.z * s * (1 + tip) * .97], [up.x, up.y, up.z], lit([0, 1, 2].map((v) => hue[v]! * .35 + top[v]! * .65) as unknown as RGB, g), 1);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, top = rows[0]!, bottom = rows[rows.length - 1]!;
      c.tri(peak, top[j]!, top[i]!);
      for (let k = 1; k < rows.length; k++) {
        const p = rows[k - 1]!, u = rows[k]!;
        c.tri(p[i]!, p[j]!, u[i]!);
        c.tri(p[j]!, u[j]!, u[i]!);
      }
      if (foot >= 0) c.tri(bottom[i]!, bottom[j]!, foot);
    }
  };
  // rows from the back to the front, every second one set off by half a fruit; the outermost lie against the tray's rim
  const w = W - q * 1.08, d = D - q * 1.08, rows = Math.max(1, Math.round(2 * d / (q * 1.72)) + 1), many = Math.max(1, Math.floor(w / (q * .97)) + 1), leaves: V3[] = [];
  for (let j = 0; j < rows; j++) {
    const z0 = rows > 1 ? -d + 2 * d * j / (rows - 1) : 0, odd = j % 2, count = Math.max(1, many - odd), step = many > 1 ? 2 * w / (many - 1) : 0;
    for (let i = 0; i < count; i++) { const e = q * .07, s = q * between(r, .95, 1.06), x = Math.max(-w, Math.min(w, (i - (count - 1) / 2) * step + between(r, -e, e))), z = Math.max(-d, Math.min(d, z0 + between(r, -e, e))), y = mound(x, z) + q * between(r, .62, .92); one(x, y, z, s, .5 + .5 * Math.min(1, mound(x, z) / up0 + .3)); if (r() < .06) leaves.push([x, y + s * tall, z]); }
  }
  gloss = 0;
  // a leaf here and there that came with them; it points into the tray
  if (of !== 'garlic') for (const [x, y, z] of leaves.slice(0, 3)) { const h = Math.atan2(-z, -x) + between(r, -.9, .9), L = q * .95, [u, v] = [Math.cos(h) * L, Math.sin(h) * L], green = lit([.055, .13, .025], between(r, .9, 1.5)), N: V3 = [0, 1, 0], P = [put([x, y - .002, z], N, green, 1), put([x + u - v * .38, y + .009, z + v + u * .38], N, green, 1), put([x + u * 2, y - .008, z + v * 2], N, green, 1), put([x + u + v * .38, y + .009, z + v - u * .38], N, green, 1)] as const; c.tri(P[0], P[1], P[2]); c.tri(P[0], P[2], P[3]); }
}

export async function goodsSheets(): Promise<{ paint: THREE.Texture; form: THREE.Texture }> { const load = (url: string, colour: boolean): Promise<THREE.Texture> => sheet(url, (t) => { t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; }); const [paint, shape] = await Promise.all([load(paintUrl, true), load(formUrl, false)]); return { paint, form: shape }; }
/** `calm`, 0 to 1: colours held back, as for leaves. `plain`: the shape alone, in chalk */
export function goodsMaterial(sheets: { paint: THREE.Texture; form: THREE.Texture }, o: { calm?: number; plain?: boolean } = {}): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial(), st: N = uv(), P: N = positionView, tint: N = attribute('aTint', 'vec4'), bare: N = attribute('aWind', 'vec4').z, shape: N = texture(sheets.form, st), away: N = length(P), c = o.calm ?? 0;
  const own: N = mix(texture(sheets.paint, st).rgb.mul(1.55), vec3(.42), bare).mul(tint.rgb).mul(2), held: N = mix(vec3(own.dot(vec3(.3, .6, .1))), own, 1 - .25 * c).mul(1 - .12 * c);
  mat.name = 'goods'; mat.metalness = 0; mat.colorNode = o.plain ? vec3(.6) : held.mul(1.12); mat.aoNode = tint.a.mul(mix(mix(float(.6), float(1), smoothstep(.1, .6, shape.b)), float(1), bare));
  const wax: N = attribute('aWind', 'vec4').w.mul(bare);
  mat.roughnessNode = mix(mix(float(.72), float(.46), smoothstep(.45, .95, shape.b)).sub(wax.mul(.21)), float(.8), smoothstep(6, 18, away)); // (the tops of the fruit shine, far away they would only glitter)
  const slope: N = shape.rg.sub(.5).mul(3.2).mul(bare.oneMinus()).mul(mix(float(.8), float(.35), smoothstep(5, 20, away))), px: N = dFdx(P), py: N = dFdy(P), ux: N = dFdx(st), uy: N = dFdy(st), turn: N = ux.x.mul(uy.y).sub(uy.x.mul(ux.y)).sign(), right: N = normalize(px.mul(uy.y).sub(py.mul(ux.y)).mul(turn).add(vec3(1e-9))), up: N = normalize(py.mul(ux.x).sub(px.mul(uy.x)).mul(turn).add(vec3(1e-9)));
  mat.normalNode = normalize(transformNormalToView(normalGeometry).sub(right.mul(slope.x)).sub(up.mul(slope.y)));
  return mat;
}
