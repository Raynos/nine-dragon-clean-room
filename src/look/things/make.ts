// Tools for making furniture and doorways out of a Shape (parts/shape.ts): worn boxes, turned pots, hung and lying cloth, and a
// Shape that leaves out by itself what nobody can see from across the street. Lengths are metres.
import { Shape, type Paint, type V3 } from '../parts/shape';

export type RGB = readonly [number, number, number];
export type Dice = () => number;
export const p = (scan: string, tint: RGB = [1, 1, 1], more: Partial<Paint> = {}): Paint => ({ scan, tint, ...more });
export const plain = (tint: RGB, more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, ...more });
export const pick = <T>(r: Dice, of: readonly T[]): T => of[Math.min(of.length - 1, Math.floor(r() * of.length))];
export const between = (r: Dice, a: number, b: number): number => a + (b - a) * r();
export const dye = (paint: Paint, by: number | RGB): Paint => { const k = typeof by === 'number' ? [by, by, by] : by, t = paint.tint ?? [1, 1, 1]; return { ...paint, tint: [t[0] * k[0], t[1] * k[1], t[2] * k[2]] }; };

/** What the player sees from 15 to 60 m (.045) and from farther (.16): anything thinner than `least` is left out, pipes get five
 *  sides, edges stay sharp and cloth lies flat. The same drawing makes all three, so they never differ in place or colour. */
export class Rough extends Shape {
  constructor(readonly least: number) { super(); }
  override box(lo: V3, hi: V3, paint: Paint, o: Parameters<Shape['box']>[3] = {}): void {
    const size = [0, 1, 2].map((i) => hi[i] - lo[i]).sort((a, b) => a - b);
    if (size[1] < this.least && !paint.glow) return;
    super.box(lo, hi, paint, { ...o, bevel: 0 });
  }
  override tube(line: readonly V3[], radius: number, paint: Paint, sides = 8, ends = false): void {
    if (radius * 2 < this.least && !paint.glow) return;
    const every = Math.max(1, Math.ceil(line.length / (this.least > .1 ? 3 : 7)));
    super.tube(line.filter((_, i) => i % every === 0 || i === line.length - 1), radius, paint, Math.min(sides, this.least > .1 ? 4 : 5), ends);
  }
  override bill(id: number, at: V3, size: number): void { if (this.least < .1) super.bill(id, at, size); }
}
export const LEAST = { street: .045, far: .16 } as const;
export const least = (s: Shape): number => s instanceof Rough ? s.least : 0;

/** A box whose edges are rubbed through to what is under the paint: the band round each edge wears `edge`. */
export function worn(s: Shape, lo: V3, hi: V3, paint: Paint, edge: Paint, b = .008, skip = ''): void {
  if (least(s)) { s.box(lo, hi, paint, { skip }); return; }
  const e = Math.min(b, ...[0, 1, 2].map((i) => (hi[i] - lo[i]) / 2.02));
  s.box([lo[0] + e, lo[1] + e, lo[2]], [hi[0] - e, hi[1] - e, hi[2]], paint, { skip: `xXyY${skip}` });
  s.box([lo[0], lo[1] + e, lo[2] + e], [hi[0], hi[1] - e, hi[2] - e], paint, { skip: `zZyY${skip}` });
  s.box([lo[0] + e, lo[1], lo[2] + e], [hi[0] - e, hi[1], hi[2] - e], paint, { skip: `zZxX${skip}` });
  const c = (i: number, side: number, inset: boolean): number => side < 0 ? lo[i] + (inset ? e : 0) : hi[i] - (inset ? e : 0);
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, k = (i + 2) % 3; for (const a of [-1, 1]) for (const q of [-1, 1]) {
    const v = (along: number, onJ: boolean): V3 => { const o = [0, 0, 0]; o[i] = c(i, along, true); o[j] = c(j, a, !onJ); o[k] = c(k, q, onJ); return o as unknown as V3; };
    if (a * q > 0) s.quad(v(-1, true), v(1, true), v(1, false), v(-1, false), edge); else s.quad(v(1, true), v(-1, true), v(-1, false), v(1, false), edge);
  } }
}
/** Four legs under a top of w by d. `lean` spreads their feet. */
export function legs(s: Shape, w: number, d: number, high: number, thick: number, paint: Paint, o: { lean?: number; round?: boolean; rungs?: number; odd?: Paint } = {}): void {
  const x = w / 2 - thick, z = d / 2 - thick, lean = o.lean ?? 0; let n = 0;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const q = o.odd && n++ === 2 ? o.odd : paint;
    if (o.round || lean) s.tube([[a * x, 0, b * z], [a * (x - lean), high, b * (z - lean)]], thick / 2, q, o.round ? 7 : 4);
    else s.box([a * x - thick / 2, 0, b * z - thick / 2], [a * x + thick / 2, high, b * z + thick / 2], q, { skip: 'yY' });
  }
  if (o.rungs) for (const a of [-1, 1]) { s.box([-x, o.rungs, a * z - thick * .3], [x, o.rungs + thick * .7, a * z + thick * .3], paint, { skip: 'xX' }); s.box([a * x - thick * .3, o.rungs + .05, -z], [a * x + thick * .3, o.rungs + .05 + thick * .7, z], paint, { skip: 'zZ' }); }
}
/** A pot, a bucket, a drum: a list of [radius, height] turned about the upright. Go up outside, and down again for the inside. */
export function turned(s: Shape, at: V3, line: readonly (readonly [number, number])[], paint: Paint, sides = 14, o: { from?: number; paints?: readonly Paint[] } = {}): void {
  const wide = Math.max(...line.map((q) => q[0])) * 2, l = least(s); if (l && wide < l) return;
  const n = l > .1 ? 6 : l ? Math.min(9, sides) : sides, m = line.length, dir = (j: number): [number, number] => { const a = line[j], b = line[j + 1], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / q, -(b[0] - a[0]) / q]; };
  let run = 0;
  for (let j = 0; j + 1 < m; j++) {
    const e = dir(j), soft = (o2: number): [number, number] => { if (o2 < 0 || o2 + 1 >= m) return e; const f = dir(o2); if (f[0] * e[0] + f[1] * e[1] < .55) return e; const q = Math.hypot(e[0] + f[0], e[1] + f[1]); return [(e[0] + f[0]) / q, (e[1] + f[1]) / q]; };
    const lo = soft(j - 1), hi = soft(j + 1), long = Math.hypot(line[j + 1][0] - line[j][0], line[j + 1][1] - line[j][1]), paint2 = o.paints?.[j] ?? paint, ids: number[] = [];
    for (let i = 0; i <= n; i++) for (const [[q, y], g, v] of [[line[j], lo, run], [line[j + 1], hi, run + long]] as const) { const a = (o.from ?? 0) + i / n * Math.PI * 2, c = Math.cos(a), t = Math.sin(a); ids.push(s.point([at[0] + c * q, at[1] + y, at[2] + t * q], [c * g[0], g[1], t * g[0]], i / n * Math.PI * wide, v, paint2, Math.max(0, line[m - 1][1] - y), Math.max(0, y))); }
    for (let i = 0; i < n; i++) { const [a, b, c, d] = [ids[i * 2], ids[i * 2 + 1], ids[i * 2 + 2], ids[i * 2 + 3]]; if (line[j][0] > 1e-4) s.tri(a, d, c); if (line[j + 1][0] > 1e-4) s.tri(a, b, d); }
    run += long;
  }
}
export const can = (s: Shape, at: V3, radius: number, high: number, paint: Paint, sides = 14, lid: Paint = paint): void => turned(s, at, [[radius, 0], [radius, high], [0, high]], paint, sides, { paints: [paint, lid] });
export const ball = (s: Shape, at: V3, radius: number, paint: Paint, sides = 9, flat = 1): void => turned(s, at, Array.from({ length: 6 }, (_, i) => { const a = -Math.PI / 2 + i / 5 * Math.PI; return [Math.cos(a) * radius, Math.sin(a) * radius * flat] as const; }), paint, sides);
/** A dish or bowl, open at the top, with its inside. */
export const bowl = (s: Shape, at: V3, radius: number, high: number, paint: Paint, inside: Paint = paint, sides = 12): void => turned(s, at, [[radius * .45, 0], [radius * .85, high * .55], [radius, high], [radius * .93, high], [radius * .6, high * .35], [0, high * .28]], paint, sides, { paints: [paint, paint, paint, inside, inside] });

/** Cloth: `at(u, v)` gives a point for u and v from 0 to 1, the front being where u runs right and v runs up. Both sides are drawn. */
export function cloth(s: Shape, at: (u: number, v: number) => V3, nu: number, nv: number, paint: Paint, o: { wide?: number; tall?: number; one?: boolean; stripes?: Paint } = {}): void {
  const l = least(s), N = l ? Math.max(1, Math.round(nu / (l > .1 ? 6 : 2.5))) : nu, M = l ? Math.max(1, Math.round(nv / (l > .1 ? 6 : 2.5))) : nv, W = o.wide ?? 1, T = o.tall ?? 1, d = .004;
  const normal = (u: number, v: number): V3 => { const a = at(Math.min(1, u + d), v), b = at(Math.max(0, u - d), v), c = at(u, Math.min(1, v + d)), e = at(u, Math.max(0, v - d)), x = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], y = [c[0] - e[0], c[1] - e[1], c[2] - e[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], q = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / q, n[1] / q, n[2] / q]; };
  for (const side of o.one ? [1] : [1, -1]) for (let i = 0; i < N; i++) {
    const q = o.stripes && i % 2 ? o.stripes : paint, ids: number[] = [];
    for (let k = 0; k < 2; k++) for (let j = 0; j <= M; j++) { const u = (i + k) / N, v = j / M, n = normal(u, v), c = at(u, v); ids.push(s.point([c[0] - (side < 0 ? n[0] * .004 : 0), c[1] - (side < 0 ? n[1] * .004 : 0), c[2] - (side < 0 ? n[2] * .004 : 0)], [n[0] * side, n[1] * side, n[2] * side], u * W, v * T, q)); }
    for (let j = 0; j < M; j++) { const a = j, b = M + 1 + j, c = b + 1, e = a + 1; if (side > 0) { s.tri(a + ids[0], b + ids[0], c + ids[0]); s.tri(a + ids[0], c + ids[0], e + ids[0]); } else { s.tri(a + ids[0], c + ids[0], b + ids[0]); s.tri(a + ids[0], e + ids[0], c + ids[0]); } }
  }
}
/** Cloth hung from a line at `y`, from x0 to x1, `drop` long, in folds. It faces +z. */
export const hung = (s: Shape, [x0, x1]: readonly [number, number], y: number, drop: number, z: number, paint: Paint, o: { folds?: number; deep?: number; seed?: number; stripes?: Paint; flare?: number; /** 4 points a fold and 5 rows a metre; less for what hangs high */ fine?: number } = {}): void => {
  const k = o.folds ?? Math.max(2, Math.round((x1 - x0) * 9)), deep = o.deep ?? .025, q = (o.seed ?? 0) * 1.7;
  cloth(s, (u, v) => { const low = 1 - v; return [x0 + (x1 - x0) * u + Math.sin(low * 2 + q) * .012 * low, y - drop * low - Math.sin(u * Math.PI * k * .5 + q) * .012 * low, z + (Math.sin(u * k * Math.PI * 2 + q + low * .7) * (.35 + low * .65) + Math.sin(u * k * 3.1 + q * 2) * .4 * low) * deep + (o.flare ?? 0) * low * low]; }, Math.max(3, Math.round(k * 4 * (o.fine ?? 1))), Math.max(2, Math.round(drop * 5 * (o.fine ?? 1))), paint, { wide: x1 - x0, tall: drop, stripes: o.stripes });
};
/** Cloth laid over a box of w by d at height y, hanging `over` on every side with uneven hems. */
export const laid = (s: Shape, w: number, d: number, y: number, over: number, paint: Paint, seed = 0, lump = .012): void => {
  const W = w + over * 2, D = d + over * 2;
  cloth(s, (u, v) => { const X = (u - .5) * W, Z = (.5 - v) * D, ox = Math.max(0, Math.abs(X) - w / 2), oz = Math.max(0, Math.abs(Z) - d / 2), fall = Math.max(ox, oz), wave = Math.sin(X * 11 + seed) * Math.sin(Z * 13 + seed * 2);
    return [Math.sign(X) * Math.min(Math.abs(X), w / 2 + .012 + Math.min(ox, .02) + (ox > 0 ? wave * .012 : 0)), y + (fall > 0 ? -fall * (.94 + wave * .06) : Math.abs(wave) * lump) + .006, Math.sign(Z) * Math.min(Math.abs(Z), d / 2 + .012 + Math.min(oz, .02) + (oz > 0 ? wave * .012 : 0))]; }, Math.max(8, Math.round(W * 9)), Math.max(8, Math.round(D * 9)), paint, { wide: W, tall: D, one: true });
};
/** A soft lump: a sack, a cushion, a pillow. */
export function soft(s: Shape, at: V3, [w, h, d]: V3, paint: Paint, seed = 0, sides = 12, tight = 2.6): void {
  const l = least(s), n = l > .1 ? 6 : l ? 8 : sides, m = l > .1 ? 3 : l ? 4 : 6, ids: number[] = [], pow = (v: number): number => Math.sign(v) * Math.abs(v) ** (2 / tight), q: V3[] = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = -i / n * Math.PI * 2, b = -Math.PI / 2 + j / m * Math.PI, c = pow(Math.cos(b)), k = 1 + Math.sin(i / n * Math.PI * 6 + seed) * .03 + Math.sin(j * 2.1 + seed * 3 + i / n * Math.PI * 4) * .03; q.push([at[0] + pow(Math.cos(a)) * c * w / 2 * k, at[1] + h / 2 + pow(Math.sin(b)) * h / 2, at[2] + pow(Math.sin(a)) * c * d / 2 * k]); }
  const at2 = (j: number, i: number): V3 => q[Math.min(m, Math.max(0, j)) * (n + 1) + ((i % n) + n) % n];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const A = at2(j, i + 1), B = at2(j, i - 1), C = at2(j + 1, i), D = at2(j - 1, i), x = [A[0] - B[0], A[1] - B[1], A[2] - B[2]], y = [C[0] - D[0], C[1] - D[1], C[2] - D[2]]; let N = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const g = Math.hypot(...N); N = g < 1e-7 ? [0, j ? 1 : -1, 0] : N.map((v) => v / g); const c = q[j * (n + 1) + i]; ids.push(s.point(c, N as unknown as V3, i / n * (w + d) * 1.6, j / m * h * 1.4, paint, at[1] + h - c[1], c[1] - at[1])); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = ids[j * (n + 1) + i], b = a + 1, c = a + n + 1, d2 = c + 1; if (j) s.tri(a, b, d2); if (j < m - 1) s.tri(a, d2, c); }
}
/** A loose wire or hose that hangs between two points. */
export const wire = (s: Shape, a: V3, b: V3, sag: number, radius = .006, paint: Paint = plain([.02, .02, .022], { wet: .4 }), n = 7): void => s.tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t] as V3; }), radius, paint, 4);

/** The colours eighty years leave behind. */
export const WOOD = p('wood-dark', [1.7, 1.15, .85], { grime: .5, wet: .1 }), RED_WOOD = p('wood-dark', [2, .85, .6], { grime: .5, wet: .25 }), PALE = p('wood-planks', [1.6, 1.4, 1.2], { grime: .4 }), PLANK = p('wood-planks', [1.1, 1, .9], { grime: .6 });
export const BARE = p('wood-planks', [2, 1.8, 1.5], { grime: .1, wet: .15 }), STEEL = p('metal-flaking', [.95, .95, 1], { grime: .5, wet: .3 }), DARK = p('metal-flaking', [.4, .4, .42], { grime: .6, wet: .2 });
export const INOX = plain([.42, .43, .44], { metal: 1, wet: .7 }), WORN_INOX = plain([.34, .34, .34], { metal: 1, wet: .4 }), BRASS = plain([.62, .4, .14], { metal: 1, wet: .6 }), RUB = plain([.5, .5, .5], { metal: 1, wet: .55 }), ZINC = plain([.3, .31, .32], { metal: .85, wet: .3 });
export const ENAMEL = plain([.72, .71, .66], { wet: .9 }), BLUE_RIM = plain([.03, .07, .24], { wet: .9 }), CHINA = plain([.66, .68, .66], { wet: .95 }), BLACK = plain([.015, .015, .017], { wet: .5 });
/** Paint, plastic, card or cloth of one colour: the smoothest scan under a dye, so that dirt, rain and wear fall on it as on all else. The scan is grey .2 and a tint goes to 2, so very pale ones are laid flat. */
export const dyed = (c: RGB, more: Partial<Paint> = {}): Paint => Math.max(...c) > .4 ? plain(c, more) : p('concrete-plain', [c[0] / .21, c[1] / .2, c[2] / .18], { grime: .6, ...more });
export const plastic = (c: RGB): Paint => dyed([c[0] * .72, c[1] * .72, c[2] * .72], { wet: .55, grime: .7 });
export const PAPER = plain([.45, .4, .3]), CARD = dyed([.24, .16, .09], { grime: .8 });
export const painted = (tint: RGB, more: Partial<Paint> = {}): Paint => p('metal-green', [tint[0] * 6, tint[1] * 4.2, tint[2] * 9].map((v) => Math.min(2, v)) as unknown as RGB, { grime: .6, wet: .35, ...more });
/** cotton, canvas, oilcloth: colours that were bright once */
export const CLOTHS: readonly RGB[] = [[.36, .07, .05], [.05, .13, .25], [.4, .34, .24], [.09, .2, .15], [.42, .24, .08], [.26, .11, .2], [.18, .19, .2], [.45, .4, .34]];
export const PLASTICS: readonly RGB[] = [[.5, .03, .025], [.02, .13, .42], [.02, .26, .12], [.6, .3, .02], [.5, .47, .42], [.5, .1, .2]];
