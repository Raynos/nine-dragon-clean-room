// Cloth that hangs still: the curtains before the beds, the towel over a ladder, the washing. Soft folds with their own normals, seen from both sides.
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';

export type Tint = readonly [number, number, number];
export interface Cloth {
  /** its upper left corner; it hangs down from there and runs to +x */ at: V3; wide: number; long: number; tint: Tint; seed: number;
  /** how many folds: left out, one to about 13 cm */ folds?: number;
  /** stripes: every which fold is of the second colour, and that colour */ stripe?: { every: number; tint: Tint };
  /** few corners, for what nobody comes near to */ far?: boolean;
  /** how much deeper its folds are than those of a thin curtain */ deep?: number;
  /** small flowers printed on its front, in this colour */ print?: Tint;
}
/** Narrow at the rod, wider and uneven at the foot, as cloth hangs that somebody pushes aside twice a day; no two folds alike, and no straight hem */
export function cloth(s: Shape, { at: [x0, y0, z0], wide, long, tint, seed, folds = Math.max(2, Math.round(wide / .13)), stripe, far, deep: more = 1, print }: Cloth): void {
  const n = folds * (far ? 4 : 7), rows = far ? [0, 1] : [0, .3, .72, 1], q = hash2(seed, 201) * 6.3, by = (t: Tint, k: number): Paint => ({ scan: 'plain', tint: [t[0] * k, t[1] * k, t[2] * k], wet: 0, grime: .7 });
  const deep = (u: number, v: number): number => { const a = (u + .05 * Math.sin(u * 7.3 + q)) * folds * Math.PI * 2 + q; return (Math.sin(a) + .45 * Math.sin(a * .53 + q * 2)) * (.007 + .02 * Math.sqrt(v)) * more; };
  const hem = (u: number): number => .02 * Math.sin(u * 5.1 + q) + .009 * Math.sin(u * folds * 6.3 + q * 3);
  const spot = (i: number, v: number): V3 => { const u = i / n; return [x0 + wide * (u + .015 * v * Math.sin(u * 9 + q)), y0 - v * (long + hem(u)), z0 + deep(u, v)]; };
  const normal = (i: number, v: number, side: number): V3 => { const e = .25 / n, u = i / n, d = (deep(u + e, v) - deep(u - e, v)) / (2 * e * wide), l = Math.hypot(d, 1); return [-d / l * side, 0, side / l]; };
  for (let i = 0; i < n; i++) {
    const t = stripe && Math.floor(i / n * folds * 2) % stripe.every === 0 ? stripe.tint : tint, k = 1 - .12 * hash2(Math.floor(i / 7), seed + 3);
    for (const side of [1, -1]) {
      const paint = by(t, side > 0 ? k : k * .6), id = rows.map((v) => [i, i + 1].map((j) => { const p = spot(j, v); return s.point(p, normal(j, v, side), p[0], p[1], paint); }));
      for (let r = 1; r < rows.length; r++) { const [a, b] = id[r]!, [d, c] = id[r - 1]!; if (side > 0) { s.tri(a!, b!, c!); s.tri(a!, c!, d!); } else { s.tri(b!, a!, d!); s.tri(b!, d!, c!); } }
    }
  }
  if (!print) return; const paint = by(print, 1.1), across = Math.round(wide / .085), down = Math.round(long / .1);
  for (let i = 0; i < across; i++) for (let k = 0; k < down; k++) { // four petals, lying on the fold where they are
    const u = (i + .3 + .4 * (k % 2)) / across, v = (k + .5) / down, r = .017, at = (dx: number, dy: number): V3 => { const p = spot((u + dx / wide) * n, v - dy / long); return [p[0], p[1], p[2] + .0035]; };
    if (u + r / wide < 1) for (const [ax, ay] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) s.quad(at(0, 0), at((ax + ay) * r * .5, (ay - ax) * r * .5), at(ax * r, ay * r), at((ax - ay) * r * .5, (ay + ax) * r * .5), paint);
  }
}
