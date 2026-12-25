// What use does to things one can touch, shared by the shutter, the door, the steps and the rails: a sheet whose paint changes from place to place (dirt at the foot, grease round
// the lock), and the small iron that holds them. Metres; the face of a sheet looks along +z.
import type { Paint, Shape, V3 } from '../parts/shape';
import { BRASS, INOX, RUB, dye } from '../things/make';

/** how a paint looks where it is used: `k` times as bright, and dirtier or more polished */
export const used = (p: Paint, k: number, grime = 0, wet = 0): Paint => { const q = dye(p, k); return { ...q, grime: Math.min(1, Math.max(0, (q.grime ?? .5) + grime)), wet: Math.min(1, Math.max(0, (q.wet ?? 0) + wet)) }; };
/** 1 at the middle, 0 from `r` metres on, soft in between */
export const spot = (x: number, y: number, at: readonly [number, number], r: number): number => { const t = Math.min(1, Math.hypot(x - at[0], y - at[1]) / r), k = 1 - t; return k * k * (3 - 2 * k); };
/** `n` equal steps from a to b, both ends with it */
export const steps = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

/** A sheet of points at `xs` by `ys` whose paint is asked for at every point and flows from one to the next. `z` may bend it: the light follows. All points wear one scan */
export function sheet(s: Shape, xs: readonly number[], ys: readonly number[], paint: (x: number, y: number) => Paint, o: { z?: (x: number, y: number) => number; shift?: number; top?: number; base?: number } = {}): void {
  const z = o.z ?? (() => 0), e = 1e-3, low = o.base ?? ys[0]!, high = o.top ?? ys.at(-1)!, ids: number[] = [];
  for (const y of ys) for (const x of xs) {
    const a = (z(x + e, y) - z(x - e, y)) / (2 * e), b = (z(x, y + e) - z(x, y - e)) / (2 * e), l = Math.hypot(a, b, 1);
    ids.push(s.point([x, y, z(x, y)], [-a / l, -b / l, 1 / l], x + (o.shift ?? 0), y, paint(x, y), high - y, y - low));
  }
  const n = xs.length; for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < n; i++) { const a = ids[j * n + i]!, b = ids[j * n + i + 1]!, c = ids[(j + 1) * n + i + 1]!, d = ids[(j + 1) * n + i]!; s.tri(a, b, c); s.tri(a, c, d); }
}

/** the head of a screw or a bolt, its foot at `at`: six sides and a flat top */
export function bolt(s: Shape, [x, y, z]: V3, r = .009, paint: Paint = RUB): void {
  const at = (k: number, d: number): V3 => [x + Math.cos(k * Math.PI / 3) * r, y + Math.sin(k * Math.PI / 3) * r, z + d], top: number[] = [];
  for (let k = 0; k < 6; k++) { s.quad(at(k + 1, 0), at(k, 0), at(k, r * .7), at(k + 1, r * .7), paint); top.push(s.point(at(k, r * .7), [0, 0, 1], k * .01, 0, paint)); }
  for (let k = 1; k < 5; k++) s.tri(top[0]!, top[k]!, top[k + 1]!);
}
/** a padlock whose shackle goes through a staple at `at`; it hangs below it */
export function padlock(s: Shape, [x, y, z]: V3, o: { size?: number; body?: Paint } = {}): void {
  const k = (o.size ?? .05) / .05; s.box([x - .025 * k, y - .062 * k, z - .011 * k], [x + .025 * k, y - .02 * k, z + .011 * k], o.body ?? BRASS, { bevel: .004 * k });
  s.tube([[x - .015 * k, y - .024 * k, z], [x - .015 * k, y - .002 * k, z], [x - .008 * k, y + .008 * k, z], [x + .008 * k, y + .008 * k, z], [x + .015 * k, y - .002 * k, z], [x + .015 * k, y - .024 * k, z]], .0035 * k, INOX, 5);
}
