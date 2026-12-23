// What is left of the painting on the new door: it comes from the scenery store, and somebody has painted it red. A golden bird on each leaf, the two of them
// face to face, in tapered strokes of old gold leaf with chips out of it. Drawn as geometry, so every place that hangs this door has it and nothing is loaded.
import type { Paint, Shape } from '../../look/parts/shape';

type P = readonly [number, number];
/** a curve of four points, and how wide it is at its start, in its middle and at its end */
type Stroke = readonly [P, P, P, P, number, number, number];
const GOLD: Paint = { scan: 'plain', tint: [.8, .5, .16], metal: .35, wet: .5 }, WORN: Paint = { ...GOLD, tint: [.56, .3, .1], wet: .3 };
const at = ([a, b, c, d]: readonly P[], t: number): P => { const u = 1 - t, f = (k: 0 | 1): number => u ** 3 * a![k] + 3 * u * u * t * b![k] + 3 * u * t * t * c![k] + t ** 3 * d![k]; return [f(0), f(1)]; };
const toward = (a: P, b: P): P => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

/** metres on one leaf: x from the seam out, y up from the sill */
function bird(): Stroke[] {
  const all: Stroke[] = [], s = (a: P, b: P, c: P, d: P, w0: number, w1: number, w2: number): void => { all.push([a, b, c, d, w0 * 1.6, w1 * 1.6, w2 * 1.6]); };
  const fan = (root: P, from: number, to: number, long: number, less: number, n: number, bend: number, wide: number, along: P): void => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = (from + (to - from) * t) * Math.PI / 180, l = long + (less - long) * Math.sin(Math.PI * (.25 + .6 * t)), x = root[0] + along[0] * t, y = root[1] + along[1] * t, c = Math.cos(a), e = Math.sin(a);
      const q = (k: number, b: number): P => [x + c * l * k - e * b * l, y + e * l * k + c * b * l]; s([x, y], q(.35, bend), q(.75, bend), q(1, 0), .005, wide, .003);
    }
  };
  // the head, its beak and crest, the wattle, and the neck in two lines
  s([.3, 2.13], [.27, 2.2], [.33, 2.25], [.39, 2.2], .012, .034, .016); s([.315, 2.17], [.27, 2.18], [.23, 2.16], [.195, 2.1], .03, .02, .002);
  for (const [x, y, k] of [[.02, .2, .05], [.1, .21, .06], [.17, .17, .07]] as const) s([.35, 2.23], [.35 + x * .2 - k * .4, 2.23 + y * .5], [.35 + x * .6, 2.23 + y], [.35 + x + k * .5, 2.23 + y * .92], .005, .011, .013);
  s([.3, 2.12], [.28, 2.08], [.3, 2.04], [.28, 2], .008, .012, .003); s([.32, 2.12], [.36, 1.98], [.26, 1.88], [.34, 1.7], .01, .014, .01); s([.4, 2.18], [.47, 2.04], [.42, 1.95], [.52, 1.84], .01, .014, .006);
  // the breast, filled in two broad strokes
  s([.4, 1.93], [.36, 1.78], [.42, 1.62], [.62, 1.47], .02, .055, .02); s([.46, 1.86], [.44, 1.72], [.52, 1.6], [.66, 1.46], .012, .045, .02); s([.34, 1.7], [.37, 1.53], [.52, 1.46], [.68, 1.42], .01, .02, .006);
  // the raised wing: long quills, and two rows of short ones over their roots; one leg, drawn up
  fan([.52, 1.84], 112, 8, .5, .42, 10, .12, .017, [.12, -.14]); fan([.5, 1.82], 104, 18, .17, .1, 7, .14, .02, [.12, -.13]); fan([.49, 1.79], 98, 20, .07, .05, 6, .1, .018, [.12, -.11]);
  s([.56, 1.46], [.54, 1.4], [.49, 1.39], [.45, 1.35], .01, .008, .004); for (const [x, y] of [[-.05, 0], [-.045, -.035], [-.01, -.045]] as const) s([.45, 1.35], [.45 + x * .4, 1.35 + y * .2], [.45 + x * .8, 1.35 + y * .7], [.45 + x, 1.35 + y], .004, .006, .002);
  // the tail: long feathers that sweep out and down and curl back, with barbs, and an eye at the end of each
  for (const c of [[[.7, 1.42], [.98, 1.2], [1.02, .72], [.74, .42]], [[.68, 1.42], [.86, 1.16], [.86, .74], [.52, .6]], [[.66, 1.41], [.74, 1.14], [.68, .92], [.36, .84]], [[.71, 1.44], [1.08, 1.34], [1.05, .86], [.98, .5]]] as const) {
    s(c[0], c[1], c[2], c[3], .012, .016, .007);
    for (let i = 2; i < 9; i++) {
      const t = i / 9, p = at(c, t), d = toward(p, at(c, t + .02)), k = .065 + .05 * t;
      for (const a of [-1, 1]) { const v: P = [d[0] * .75 - d[1] * a * .66, d[1] * .75 + d[0] * a * .66], q = (u: number, w: number): P => [p[0] + v[0] * k * u + d[0] * k * w, p[1] + v[1] * k * u + d[1] * k * w]; s(p, q(.4, 0), q(.8, .1), q(1, .3), .004, .011, .002); }
    }
    const end = c[3], d = toward(at(c, .97), end), x = end[0] + d[0] * .05, y = end[1] + d[1] * .05;
    for (const [r, w] of [[.052, .012], [.022, .02]] as const) for (const a of [1, -1]) s([x + a * r, y], [x + a * r, y + a * r * 4 / 3], [x - a * r, y + a * r * 4 / 3], [x - a * r, y], w * .8, w, w * .8);
  }
  // and the clouds under it
  for (const [x, y, k] of [[.3, .3, 1], [.62, .22, 1.15], [.9, .32, .8]] as const) { s([x - .16 * k, y - .03], [x - .12 * k, y + .08 * k], [x - .02 * k, y + .09 * k], [x, y], .004, .014, .012); s([x, y], [x + .02 * k, y + .1 * k], [x + .13 * k, y + .07 * k], [x + .16 * k, y - .03], .012, .014, .004); s([x - .2 * k, y - .045], [x - .08 * k, y - .06], [x + .08 * k, y - .06], [x + .2 * k, y - .045], .003, .012, .003); }
  return all;
}
let strokes: Stroke[] | undefined;

/** On one leaf, whose outer edge is at `side` (-1 left, 1 right) and whose face to the street is at `z`. About 950 triangles */
export function goldBird(s: Shape, side: number, z: number): void {
  let n = side > 0 ? 7 : 4; const chipped = (): boolean => (n = (n * 16807) % 2147483647) / 2147483647 < .045;
  for (const [a, b, c, d, w0, w1, w2] of (strokes ??= bird())) {
    const curve = [a, b, c, d], long = Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1]) + Math.hypot(d[0] - c[0], d[1] - c[1]), many = Math.max(2, Math.min(9, Math.round(long / .05))), low = Math.max(a[1], d[1]) < .5, row: [P, P][] = [];
    for (let i = 0; i <= many; i++) { const t = i / many, p = at(curve, t), v = toward(at(curve, Math.max(0, t - .02)), at(curve, Math.min(1, t + .02))), w = (t < .5 ? w0 + (w1 - w0) * t * 2 : w1 + (w2 - w1) * (t * 2 - 1)) / 2; row.push([[p[0] - v[1] * w, p[1] + v[0] * w], [p[0] + v[1] * w, p[1] - v[0] * w]]); }
    for (let i = 0; i < many; i++) {
      if (chipped() || (low && chipped())) continue; const [l0, r0] = row[i]!, [l1, r1] = row[i + 1]!, q = ([x, y]: P): [number, number, number] => [side * x, y, z], paint = low ? WORN : GOLD;
      if (side > 0) s.quad(q(r0), q(r1), q(l1), q(l0), paint); else s.quad(q(l0), q(l1), q(r1), q(r0), paint);
    }
  }
}
