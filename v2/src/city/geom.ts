/** Small plan-view and 3D geometry helpers for the city plan. */
import type { Prism, Vec2, Vec3, WellSection } from './types';

export function inPoly(poly: readonly Vec2[], x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) {
      inside = !inside;
    }
  }
  return inside;
}

/** Distance from a plan point to the outline of a polygon. */
export function polyEdgeDist(poly: readonly Vec2[], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j], b = poly[i];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const l2 = dx * dx + dz * dz;
    const t = l2 ? clamp01(((x - a[0]) * dx + (z - a[1]) * dz) / l2) : 0;
    best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return best;
}

/** Distance to a polygon in plan: 0 inside. */
export function polyDist(poly: readonly Vec2[], x: number, z: number): number {
  return inPoly(poly, x, z) ? 0 : polyEdgeDist(poly, x, z);
}

export function inPrism(p: Prism, x: number, y: number, z: number): boolean {
  return y >= p.y0 && y <= p.y1 && inPoly(p.poly, x, z);
}

export function polyArea(poly: readonly Vec2[]): number {
  let s = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    s += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
  }
  return Math.abs(s) / 2;
}

export function centroid(poly: readonly Vec2[]): Vec2 {
  let x = 0, z = 0;
  for (const p of poly) { x += p[0]; z += p[1]; }
  return [x / poly.length, z / poly.length];
}

/** Narrowest width of a polygon: the least gap between two parallel lines. */
export function minWidth(poly: readonly Vec2[]): number {
  let best = Infinity;
  for (let deg = 0; deg < 180; deg += 2) {
    const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
    let lo = Infinity, hi = -Infinity;
    for (const [x, z] of poly) {
      const d = x * c + z * s;
      lo = Math.min(lo, d);
      hi = Math.max(hi, d);
    }
    best = Math.min(best, hi - lo);
  }
  return best;
}

export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

export const dist3 = (a: Vec3, b: Vec3): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Plan distance, ignoring height. */
export const distXZ = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[2] - b[2]);

export const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Points along a polyline, at most `step` metres apart, vertices included. */
export function samplePath(path: readonly Vec3[], step: number): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const n = Math.max(1, Math.ceil(dist3(path[i], path[i + 1]) / step));
    for (let k = 0; k < n; k++) out.push(lerp3(path[i], path[i + 1], k / n));
  }
  out.push(path[path.length - 1]);
  return out;
}

export function pathLength(path: readonly Vec3[]): number {
  let s = 0;
  for (let i = 0; i + 1 < path.length; i++) s += dist3(path[i], path[i + 1]);
  return s;
}

/** The outline of a Well at height y, or null above or below it. */
export function wellAt(well: { readonly sections: readonly WellSection[] }, y: number): Vec2[] | null {
  const s = well.sections;
  if (y < s[0].y || y > s[s.length - 1].y) return null;
  let i = 0;
  while (i + 2 < s.length && y > s[i + 1].y) i++;
  const lo = s[i], hi = s[i + 1];
  const t = (y - lo.y) / (hi.y - lo.y);
  return lo.poly.map((p, k): Vec2 =>
    [p[0] + (hi.poly[k][0] - p[0]) * t, p[1] + (hi.poly[k][1] - p[1]) * t]);
}

/** Distance from p to triangle a, b, c. */
export function triDist(p: Vec3, a: Vec3, b: Vec3, c: Vec3): number {
  const sub = (u: Vec3, v: Vec3): Vec3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
  const dot = (u: Vec3, v: Vec3): number => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a);
  const d00 = dot(ab, ab), d01 = dot(ab, ac), d11 = dot(ac, ac);
  const d20 = dot(ap, ab), d21 = dot(ap, ac);
  const den = d00 * d11 - d01 * d01;
  if (den > 1e-9) {
    const v = (d11 * d20 - d01 * d21) / den, w = (d00 * d21 - d01 * d20) / den;
    if (v >= 0 && w >= 0 && v + w <= 1) {
      return dist3(p, [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]);
    }
  }
  return Math.min(segDist(p, a, b), segDist(p, b, c), segDist(p, a, c));
}

export function segDist(p: Vec3, a: Vec3, b: Vec3): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const l2 = dx * dx + dy * dy + dz * dz;
  const t = l2 ? clamp01(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy + (p[2] - a[2]) * dz) / l2) : 0;
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t, p[2] - a[2] - dz * t);
}

export interface Way { readonly id: string; readonly width: number; readonly path: readonly Vec3[]; readonly pts: readonly Vec3[]; readonly ends: readonly Vec3[] }
/** Where two ways pass closer than 4 m over one another without joining there. `joined`: spots where a Link joins them. */
export function clash(a: Way, b: Way, joined: readonly Vec3[] = []): Vec3 | null {
  const reach = (a.width + b.width) / 2 - 0.5, room = Math.max(13, a.width + b.width + 4);
  const on = (p: Vec3, w: readonly Vec3[]): boolean => w.some((q, k) => k + 1 < w.length && segDist(p, q, w[k + 1]) < 0.8);
  let joins: Vec3[] | null = null;
  for (const p of a.pts) {
    if (!b.pts.some((r) => Math.abs(r[1] - p[1]) < 4 && distXZ(p, r) < reach)) continue;
    joins ??= [...[...a.path, ...a.ends].filter((q) => on(q, b.path)), ...b.path.filter((q) => on(q, a.path)), ...joined];
    if (!joins.some((j) => dist3(j, p) < room)) return p;
  }
  return null;
}

/** Square metres of a polygon. */
export const area = (poly: readonly Vec2[]): number =>
  Math.abs(poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
