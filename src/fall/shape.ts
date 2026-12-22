// Boxes that may be turned about the upright: their corners, where two of them overlap, and the outline round many.
export type P2 = [x: number, z: number];
export interface Foot { x: number; z: number; hx: number; hz: number; yaw: number }

/** corners in order round the box. `yaw` as in three.js: a turn of the box's own x towards -z */
export function corners(f: Foot): P2[] {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => [f.x + a * f.hx * c + b * f.hz * s, f.z - a * f.hx * s + b * f.hz * c]);
}
/** a point in the box's own axes */
export function local(f: Foot, [x, z]: P2): P2 { const c = Math.cos(f.yaw), s = Math.sin(f.yaw), dx = x - f.x, dz = z - f.z; return [dx * c - dz * s, dx * s + dz * c]; }
export const within = (f: Foot, p: P2, by = 0): boolean => { const [u, v] = local(f, p); return Math.abs(u) <= f.hx + by && Math.abs(v) <= f.hz + by; };

/** what of `a` lies over `b`: its area, its width at the narrowest, and how far each corner of `a` is from it. null when they do not meet */
export function overlap(a: Foot, b: Foot): { area: number; thin: number; far: number[]; on: P2[] } | null {
  if (Math.hypot(a.x - b.x, a.z - b.z) >= Math.hypot(a.hx, a.hz) + Math.hypot(b.hx, b.hz)) return null;
  let poly = corners(b).map((p) => local(a, p));
  for (const [axis, sign, lim] of [[0, 1, a.hx], [0, -1, a.hx], [1, 1, a.hz], [1, -1, a.hz]] as const) {
    const out: P2[] = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], dp = lim - sign * p[axis], dq = lim - sign * q[axis];
      if (dp >= 0) out.push(p);
      if (dp * dq < 0) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    poly = out; if (poly.length < 3) return null;
  }
  let area = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; }
  area = Math.abs(area) / 2; if (area < 1e-6) return null;
  const us = poly.map((p) => p[0]), vs = poly.map((p) => p[1]);
  const far = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => { const c: P2 = [i * a.hx, j * a.hz]; return poly.some((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < 1e-6) ? 0 : nearest([...poly, poly[0]], c).d; });
  return { area, thin: Math.min(Math.max(...us) - Math.min(...us), Math.max(...vs) - Math.min(...vs)), far, on: poly.map(([u, v]): P2 => { const c = Math.cos(a.yaw), s = Math.sin(a.yaw); return [a.x + u * c + v * s, a.z - u * s + v * c]; }) };
}

/** the outline round some points, anticlockwise in x, z */
export function hull(pts: P2[]): P2[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o: P2, a: P2, b: P2): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (l: P2[]): P2[] => { const h: P2[] = []; for (const q of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 1e-9) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
}
/** the outline's sides: which way each faces, and how far out it is */
export function edges(h: P2[]): { nx: number; nz: number; at: number }[] {
  const out: { nx: number; nz: number; at: number }[] = [];
  for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue; const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; out.push({ nx, nz, at: nx * a[0] + nz * a[1] }); }
  return out;
}
/** the point of a line of points nearest to p, and how far along it is */
export function nearest(line: readonly (readonly number[])[], [x, z]: P2): { x: number; z: number; d: number; i: number; t: number } {
  let best = { x: line[0][0], z: line[0][1], d: Math.hypot(line[0][0] - x, line[0][1] - z), i: 0, t: 0 };
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0, px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z);
    if (d < best.d) best = { x: px, z: pz, d, i, t };
  }
  return best;
}
