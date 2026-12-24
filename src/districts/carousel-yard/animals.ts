// The eight animals of the carousel: carved, round, and lacquered like toys. Each looks along +z with the ground under it at 0, 1.5 m long, and has a saddle, a brass pole and a gallop of its own.
import { Shape, type Paint, type V3 } from '../../look/parts/shape';

type RGB = readonly [number, number, number];
const dye = (c: RGB, wet = .85): Paint => ({ scan: 'plain', tint: [c[0], c[1], c[2]], wet, grime: .12 });
const BRASS: Paint = { scan: 'plain', tint: [.78, .5, .14], metal: .9, wet: .8 }, GILT = dye([.8, .5, .09]), RED = dye([.62, .035, .02]), CREAM = dye([.82, .66, .42]), JADE = dye([.03, .32, .22]), BLUE = dye([.03, .12, .38]), BLACK = dye([.02, .018, .02]), WHITE = dye([.86, .82, .74]), ORANGE = dye([.84, .24, .03]), SLATE = dye([.13, .14, .18]), PINK = dye([.8, .3, .3]);
/** a bulb */
export function knob(s: Shape, [x, y, z]: V3, r: number, glow = .85): void {
  const n = 6, m = 4, p: Paint = { scan: 'plain', tint: [1, .7, .3], glow }, v = (j: number, k: number): V3 => { const f = j / m * Math.PI, a = k / n * 6.2832; return [x + Math.sin(f) * Math.cos(a) * r, y - Math.cos(f) * r, z + Math.sin(f) * Math.sin(a) * r]; };
  for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) s.quad(v(j, k + 1), v(j, k), v(j + 1, k), v(j + 1, k + 1), p);
}
/** one ring of a body: where its middle is along and up, half its width and half its height. `x` moves it sideways */
type Ring = readonly [z: number, y: number, wide: number, high: number, x?: number];
/** a smooth body through its rings, closed at both ends */
export function body(s: Shape, rings: readonly Ring[], paint: Paint | ((k: number, a: number) => Paint), n = 12): void {
  const dir = rings.map((_, i) => { const a = rings[Math.max(0, i - 1)]!, b = rings[Math.min(rings.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as const; });
  const at = (i: number, k: number): V3 => { const [z, y, w, h, x = 0] = rings[i]!, [tz, ty] = dir[i]!, a = k / n * 6.2832; return [x + Math.cos(a) * w, y + Math.sin(a) * h * tz, z - Math.sin(a) * h * ty]; };
  const normal = (i: number, k: number): V3 => { const [, , w, h] = rings[i]!, [tz, ty] = dir[i]!, a = k / n * 6.2832, u = Math.cos(a) / Math.max(w, .01), v = Math.sin(a) / Math.max(h, .01), p = rings[Math.max(0, i - 1)]!, q = rings[Math.min(rings.length - 1, i + 1)]!, slope = -(q[2] + q[3] - p[2] - p[3]) / 2 / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1), l = Math.hypot(u, v) || 1, c = 1 / Math.hypot(1, slope); return [u / l * c, (v / l * tz + slope * ty) * c, (-v / l * ty + slope * tz) * c]; };
  const own = (i: number, k: number): Paint => (typeof paint === 'function' ? paint(i, k / n) : paint), pts = rings.map((_, i) => Array.from({ length: n + 1 }, (_, k) => s.point(at(i, k), normal(i, k), k / n, i * .1, own(i, k % n))));
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { const a = pts[i]![k]!, b = pts[i]![k + 1]!, c = pts[i + 1]![k + 1]!, d = pts[i + 1]![k]!; s.tri(a, b, c); s.tri(a, c, d); }
}
const ball = (s: Shape, x: number, y: number, z: number, r: number, paint: Paint, tall = 1, n = 8): void => body(s, [-1, -.7, -.25, .25, .7, 1].map((k): Ring => { const w = Math.sqrt(Math.max(.0004, 1 - k * k)) * r; return [z + k * r, y, w, w * tall, x]; }), paint, n);
/** a leg through its joints, thinner and thinner, with a hoof or a paw */
function leg(s: Shape, x: number, line: readonly (readonly [z: number, y: number])[], thick: number, paint: Paint, foot: Paint, paw = 1): void {
  body(s, line.map(([z, y], i): Ring => { const r = thick * (1 - .6 * i / (line.length - 1)); return [z, y, r, r * (i ? 1 : 1.3), x]; }), paint, 8); const [z, y] = line[line.length - 1]!; ball(s, x, y, z, thick * .62 * paw, foot, .8, 7);
}
const eyes = (s: Shape, x: number, y: number, z: number, r = .034): void => { for (const e of [-1, 1]) { ball(s, e * x, y, z, r, WHITE, 1, 7); ball(s, e * (x + r * .62), y, z + r * .25, r * .62, BLACK, 1, 6); } };
let pole = true;
/** a cloth over the back with a gilt hem, the saddle on it, and the pole through it */
function saddle(s: Shape, y: number, wide: number, cloth: Paint, z = 0): void {
  const N = 9, arc = (k: number, out: number): readonly [number, number] => { const a = -1.75 + 3.5 * k / N; return [Math.sin(a) * (wide + out), y - wide + Math.cos(a) * (wide + out)]; };
  for (let k = 0; k < N; k++) for (const [z0, z1, out, p] of [[-.24, .24, .02, cloth], [-.28, -.24, .024, GILT], [.24, .28, .024, GILT]] as const) { const [ax, ay] = arc(k, out), [bx, by] = arc(k + 1, out); s.quad([ax, ay, z + z1], [bx, by, z + z1], [bx, by, z + z0], [ax, ay, z + z0], p); }
  body(s, [[z - .2, y + .1, .1, .03], [z - .16, y + .07, .13, .05], [z, y + .035, .14, .04], [z + .14, y + .06, .1, .04], [z + .18, y + .1, .05, .03]], RED, 10); if (!pole) return; s.tube([[0, .02, z + .2], [0, 3.05, z + .2]], .024, BRASS, 8); for (const h of [y + .55, y + 1.15]) ball(s, 0, h, z + .2, .05, BRASS);
}
/** what goes on four legs: how the parts lie is the same, how thick they are and what colour is its own */
interface Four { coat: Paint; feet: Paint; belly?: number; neck: readonly Ring[]; legs?: number; paws?: number; back?: number; cloth: Paint; stripes?: Paint }
function four(s: Shape, o: Four): void {
  const g = o.belly ?? .24, y = o.back ?? .95, coat = o.stripes ? (i: number): Paint => (i % 2 ? o.stripes! : o.coat) : o.coat, n = o.stripes ? 19 : 9;
  body(s, Array.from({ length: n }, (_, i): Ring => { const t = i / (n - 1), z = -.56 + 1.08 * t, w = Math.pow(Math.sin(Math.PI * (.08 + .84 * t)), .55); return [z, y - .02 + .05 * Math.cos(t * 6.2832), g * w * (t > .5 ? 1.02 : .96), g * w * 1.08]; }), coat, 14); body(s, o.neck, coat, 12);
  const l = o.legs ?? .1, p = o.paws ?? 1; for (const e of [-1, 1]) { const u = e > 0 ? .07 : -.02; leg(s, e * g * .62, [[.36, y - .1], [.58 + u, y - .32], [.74 + u, y - .5], [.68 + u, y - .7]], l, o.coat, o.feet, p); leg(s, e * g * .62, [[-.38, y - .06], [-.5 - u, y - .34], [-.72 - u, y - .5], [-.86 - u, y - .68]], l * 1.15, o.coat, o.feet, p); }
  saddle(s, y + g * 1.02, g * 1.04, o.cloth);
}
/** thin plates that stand up: manes, fins, crests. Points in the animal's own plane (z, y), `x` to the side */
function fin(s: Shape, line: readonly (readonly [z: number, y: number])[], paint: Paint, x0 = 0, x1 = 0): void {
  const [z0, y0] = line[0]!; for (let i = 1; i + 1 < line.length; i++) { const [bz, by] = line[i]!, [cz, cy] = line[i + 1]!, k = (j: number): number => x0 + (x1 - x0) * j / (line.length - 1), a: V3 = [x0, y0, z0], b: V3 = [k(i), by, bz], c: V3 = [k(i + 1), cy, cz]; for (const [p, q, r] of [[a, b, c], [a, c, b]] as const) { const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const, v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]] as const, m: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1, d: V3 = [m[0] / l, m[1] / l, m[2] / l]; s.tri(s.point(p, d, p[2], p[1], paint), s.point(q, d, q[2], q[1], paint), s.point(r, d, r[2], r[1], paint)); } }
}

const horse = (coat: Paint, mane: Paint, cloth: Paint) => (s: Shape): void => {
  four(s, { coat, feet: GILT, cloth, neck: [[.36, .98, .15, .2], [.52, 1.2, .11, .16], [.62, 1.4, .085, .12], [.68, 1.52, .085, .11], [.82, 1.47, .085, .1], [.98, 1.36, .06, .07], [1.05, 1.31, .05, .05], [1.07, 1.3, .01, .01]] }); eyes(s, .07, 1.52, .8);
  for (const e of [-1, 1]) fin(s, [[.66, 1.58], [.7, 1.76], [.76, 1.6]], coat, e * .05, e * .06); fin(s, [[.4, 1.16], [.24, 1.32], [.3, 1.5], [.4, 1.62], [.56, 1.68], [.7, 1.64], [.62, 1.5], [.5, 1.3]], mane, 0, .02); body(s, [[-.54, 1.02, .05, .06], [-.72, 1.1, .07, .08], [-.92, .98, .07, .09], [-1.02, .76, .05, .06], [-1, .58, .01, .01]], mane, 8); s.tube([[.09, 1.34, .92], [.1, 1.42, .72], [.12, 1.3, .52]], .012, RED, 5); s.tube([[-.09, 1.34, .92], [-.1, 1.42, .72], [-.12, 1.3, .52]], .012, RED, 5);
};
const tiger = (s: Shape): void => {
  four(s, { coat: ORANGE, stripes: BLACK, feet: WHITE, paws: 1.3, legs: .115, belly: .25, cloth: BLUE, neck: [[.4, 1, .19, .2], [.55, 1.12, .19, .2], [.66, 1.2, .16, .17]] }); ball(s, 0, 1.25, .78, .23, ORANGE, .95, 14); ball(s, 0, 1.17, .95, .11, WHITE, .8, 10); ball(s, 0, 1.22, 1.045, .035, PINK); eyes(s, .1, 1.32, .95, .04);
  for (const e of [-1, 1]) { ball(s, e * .15, 1.45, .72, .07, ORANGE); ball(s, e * .15, 1.45, .765, .042, PINK); for (const [h, l] of [[1.36, .1], [1.26, .12]] as const) s.tube([[e * .23, h, .78 - l], [e * .2, h + .02, .9]], .018, BLACK, 5); } for (const h of [1.4, 1.45]) s.tube([[-.07, h, .965 - (h - 1.4) * 1.4], [.07, h, .965 - (h - 1.4) * 1.4]], .014, BLACK, 5);
  body(s, Array.from({ length: 9 }, (_, i): Ring => { const t = i / 8; return [-.52 - .42 * Math.sin(t * 2.2), 1 + .62 * t, .05 * (i === 8 ? .3 : 1), .05 * (i === 8 ? .3 : 1), .1 * Math.sin(t * 5)]; }), (i) => (i % 2 ? BLACK : ORANGE), 8);
};
const buffalo = (s: Shape): void => {
  four(s, { coat: SLATE, feet: BLACK, belly: .3, legs: .13, back: .92, cloth: ORANGE, neck: [[.4, .98, .2, .24], [.6, 1.04, .16, .19], [.74, 1.06, .13, .16], [.9, .96, .12, .13], [1.02, .88, .1, .1], [1.06, .86, .02, .02]] }); eyes(s, .115, 1.1, .82); for (const e of [-1, 1]) { body(s, Array.from({ length: 7 }, (_, i): Ring => { const t = i / 6; return [.7 - .34 * t * t, 1.18 + .12 * Math.sin(t * 2.4), .052 * (1 - .9 * t), .052 * (1 - .9 * t), e * (.09 + .4 * Math.sin(t * 1.9))]; }), CREAM, 7); fin(s, [[.68, 1.12], [.62, 1.16], [.56, 1.08], [.64, 1.04]], SLATE, e * .14, e * .34); } ball(s, 0, .84, 1.06, .05, PINK, .6); s.tube([[0, 1, -.56], [.03, .8, -.72], [0, .56, -.7]], .02, SLATE, 6); ball(s, 0, .53, -.7, .05, BLACK);
};
const hare = (s: Shape): void => {
  four(s, { coat: WHITE, feet: PINK, belly: .23, legs: .09, paws: 1.2, cloth: JADE, neck: [[.36, 1, .15, .17], [.5, 1.14, .13, .14]] }); ball(s, 0, 1.26, .62, .19, WHITE, .95, 12); ball(s, 0, 1.2, .78, .08, WHITE, .8); ball(s, 0, 1.24, .855, .028, PINK); eyes(s, .13, 1.32, .7, .036); for (const e of [-1, 1]) { body(s, [[.54, 1.4, .04, .02, e * .07], [.44, 1.58, .06, .025, e * .09], [.3, 1.76, .055, .022, e * .11], [.18, 1.86, .01, .01, e * .12]], WHITE, 8); body(s, [[.56, 1.44, .02, .012, e * .072], [.47, 1.59, .035, .014, e * .092], [.34, 1.74, .03, .012, e * .112], [.26, 1.8, .005, .005, e * .115]], PINK, 6); } ball(s, 0, 1.06, -.62, .1, WHITE);
};
const carp = (s: Shape): void => {
  const gold = (i: number, a: number): Paint => (a > .5 ? CREAM : (i + Math.round(a * 12)) % 2 ? dye([.8, .12, .02]) : ORANGE); body(s, [[1, .96, .02, .02], [.96, .97, .09, .1], [.82, .99, .16, .19], [.62, 1, .21, .26], [.4, 1, .24, .31], [.18, .99, .24, .32], [-.04, .98, .22, .3], [-.26, .98, .18, .25], [-.46, 1, .13, .18], [-.64, 1.04, .08, .12], [-.78, 1.1, .04, .1]], gold, 16); eyes(s, .165, 1.07, .82, .045); s.tube([[.05, .93, .985], [0, .91, 1.01], [-.05, .93, .985]], .02, RED, 6);
  for (const e of [-1, 1]) { fin(s, [[-.74, 1.1], [-1, 1.5], [-1.22, 1.62], [-1.12, 1.36], [-1.08, 1.12]], RED, 0, e * .14); fin(s, [[-.74, 1.1], [-1.08, 1.12], [-1.16, .84], [-1.1, .66], [-.94, .8]], RED, 0, e * .14); fin(s, [[.42, .84], [.2, .62], [-.02, .54], [.06, .74], [.24, .86]], RED, e * .2, e * .42); s.tube([[e * .06, .9, .97], [e * .14, .8, 1.03], [e * .16, .74, .98]], .009, CREAM, 5); }
  fin(s, [[.34, 1.28], [.2, 1.56], [-.02, 1.52], [-.24, 1.4], [-.3, 1.2]], RED); saddle(s, 1.3, .25, BLUE, .02);
};
const goose = (s: Shape): void => {
  body(s, [[-.82, 1.16, .02, .02], [-.7, 1.12, .1, .07], [-.46, 1.02, .2, .18], [-.16, .96, .27, .26], [.16, .95, .28, .28], [.4, 1, .22, .25], [.54, 1.1, .13, .17], [.6, 1.26, .085, .1], [.58, 1.46, .068, .075], [.6, 1.62, .07, .075], [.68, 1.72, .085, .085], [.79, 1.72, .07, .07], [.85, 1.7, .03, .03]], WHITE, 14); eyes(s, .068, 1.755, .72, .026); body(s, [[.8, 1.71, .045, .04], [.93, 1.69, .04, .022], [1.02, 1.67, .015, .012]], ORANGE, 8); ball(s, 0, 1.79, .8, .04, ORANGE);
  for (const e of [-1, 1]) { body(s, [[.34, 1.04, .03, .1, e * .27], [.1, 1.07, .045, .17, e * .3], [-.24, 1.08, .04, .16, e * .29], [-.56, 1.14, .025, .1, e * .24], [-.8, 1.24, .01, .02, e * .2]], CREAM, 9); leg(s, e * .13, [[0, .74], [-.1, .52], [-.24, .36]], .05, ORANGE, ORANGE, 1.6); } s.tube([[0, 1.36, .5], [0, 1.31, .68]], .02, RED, 5); saddle(s, 1.22, .28, RED, -.02);
};
const dragon = (s: Shape): void => {
  const scale = (i: number, a: number): Paint => (a > .58 && a < .92 ? GILT : i % 2 ? JADE : dye([.05, .46, .3])); body(s, Array.from({ length: 19 }, (_, i): Ring => { const t = i / 18, z = -1.02 + 1.66 * t, r = .05 + .17 * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + t * .8)), .8); return [z, .98 + .13 * Math.sin(t * 8.6 + .6) * (1 - t * .3) + .34 * t ** 5, r, r * 1.05]; }), scale, 14);
  body(s, [[.56, 1.3, .16, .17], [.7, 1.42, .17, .16], [.86, 1.42, .15, .12], [1.02, 1.36, .11, .075], [1.14, 1.35, .09, .06], [1.18, 1.35, .02, .02]], JADE, 12); body(s, [[.76, 1.27, .12, .05], [.94, 1.21, .09, .035], [1.08, 1.19, .06, .025], [1.1, 1.19, .01, .01]], GILT, 9); eyes(s, .13, 1.52, .84, .05); for (const e of [-1, 1]) { body(s, [[.68, 1.54, .035, .035, e * .08], [.52, 1.7, .03, .03, e * .13], [.34, 1.78, .022, .022, e * .15], [.24, 1.9, .005, .005, e * .17]], CREAM, 7); s.tube([[e * .08, 1.34, 1.12], [e * .2, 1.4, 1.2], [e * .26, 1.56, 1.1], [e * .24, 1.66, 1.16]], .011, GILT, 5); leg(s, e * .16, [[.34, .98], [.54, .74], [.66, .56], [.62, .4]], .085, JADE, GILT, 1.4); leg(s, e * .14, [[-.44, .98], [-.56, .72], [-.74, .54], [-.86, .4]], .085, JADE, GILT, 1.4); fin(s, [[.66, 1.36], [.46, 1.52], [.4, 1.38], [.3, 1.28], [.5, 1.2]], RED, e * .14, e * .28); }
  for (let i = 0; i < 9; i++) { const t = .2 + i * .075, z = -1.02 + 1.66 * t, y = .98 + .13 * Math.sin(t * 8.6 + .6) * (1 - t * .3) + .34 * t ** 5 + .16; if (Math.abs(z) > .24) fin(s, [[z + .07, y], [z - .02, y + .15], [z - .08, y]], RED); } fin(s, [[-.98, 1.02], [-1.16, 1.24], [-1.32, 1.2], [-1.22, 1.06], [-1.3, .92], [-1.12, .9]], RED); saddle(s, 1.2, .23, RED, 0);
};
/** in their order on the deck */ export const BEASTS: readonly ((s: Shape) => void)[] = [dragon, horse(CREAM, RED, BLUE), tiger, goose, buffalo, carp, hare, horse(BLACK, GILT, RED)];
/** one that is not on the carousel yet: without its pole */ export function loose(s: Shape, k: number): void { pole = false; try { SPARE[k]!(s); } finally { pole = true; } }
const SPARE = [horse(WHITE, BLUE, JADE), hare, tiger] as const;
