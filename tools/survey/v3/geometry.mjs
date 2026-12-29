// Conservative contact with the *closed* metre. A cloth precisely on a cell boundary
// belongs to both views. Filling a solid instead tests the metre's centre in the actual hull.
import { bit } from './volume.mjs';

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b, f = 1) => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (p) => {
  const d = Math.hypot(...p);
  if (!d) throw new Error('Zero length direction');
  return [p[0] / d, p[1] / d, p[2] / d];
};
export const yaw = (radians) => ({ x: 0, y: Math.sin(radians / 2), z: 0, w: Math.cos(radians / 2) });
export function basis({ x, y, z, w } = { x: 0, y: 0, z: 0, w: 1 }) {
  const s = 2 / (x * x + y * y + z * z + w * w);
  if (!Number.isFinite(s)) throw new Error('Bad rotation');
  return [
    [1 - s * (y * y + z * z), s * (x * y + w * z), s * (x * z - w * y)],
    [s * (x * y - w * z), 1 - s * (x * x + z * z), s * (y * z + w * x)],
    [s * (x * z + w * y), s * (y * z - w * x), 1 - s * (x * x + y * y)],
  ];
}
const faces = [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]];
const EPS = 1e-7;
export function vertices(b) {
  const axes = basis(b.rot), out = [];
  if (b.hull && b.hull.length !== 24) throw new Error('Unknown collision hull');
  for (let j = 0; j < 8; j++) {
    const a = b.hull?.[3 * j] ?? (j & 1 ? b.hx : -b.hx);
    const c = b.hull?.[3 * j + 1] ?? (j & 2 ? b.hy : -b.hy);
    const d = b.hull?.[3 * j + 2] ?? (j & 4 ? b.hz : -b.hz);
    out.push([b.x + axes[0][0] * a + axes[1][0] * c + axes[2][0] * d,
      b.y + axes[0][1] * a + axes[1][1] * c + axes[2][1] * d,
      b.z + axes[0][2] * a + axes[1][2] * c + axes[2][2] * d]);
  }
  return out;
}

export function planesOf(corners) {
  return faces.map(([a, b, c, d]) => {
    const n = cross(sub(corners[c], corners[a]), sub(corners[d], corners[b]));
    return [...n, dot(n, corners[a])];
  });
}
export function inside(planes, x, y, z) {
  for (let j = 0; j < 6; j++) {
    const p = planes[j];
    if (x * p[0] + y * p[1] + z * p[2] > p[3] + EPS) return false;
  }
  return true;
}

/** Triangle against all closed voxels it meets. The three grid axes give the loop bounds.
 * The normal and the nine edge cross products are the other separating axes. Build them
 * once per triangle. Single-metre details avoid the loop entirely. */
export function raster(world, index) {
  const { width: w, half: h, plane, bins } = world;
  const axes = new Float64Array(50);
  const stats = { triangles: 0, degenerate: 0, outside: 0, bodies: 0 };
  function triangle(a, b, c, mask = bit.skin, group = 0) {
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) + h - EPS));
    const x1 = Math.min(w - 1, Math.floor(Math.max(a[0], b[0], c[0]) + h + EPS));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - EPS));
    const y1 = Math.min(w - 1, Math.floor(Math.max(a[1], b[1], c[1]) + EPS));
    const z0 = Math.max(0, Math.floor(Math.min(a[2], b[2], c[2]) + h - EPS));
    const z1 = Math.min(w - 1, Math.floor(Math.max(a[2], b[2], c[2]) + h + EPS));
    if (!Number.isFinite(x0 + x1 + y0 + y1 + z0 + z1)) throw new Error('Non-finite face');
    if (x1 < x0 || y1 < y0 || z1 < z0) { stats.outside++; return; }
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (!(nx || ny || nz)) { stats.degenerate++; return; }
    stats.triangles++;
    if (mask & bit.skin) index?.insert(a, b, c, group, x0, x1, y0, y1, z0, z1);
    if (x0 === x1 && y0 === y1 && z0 === z1) {
      bins[y0 * plane + z0 * w + x0] |= mask; return;
    }
    let n = 0;
    const axis = (x, y, z) => {
      if (!(x || y || z)) return;
      const m = (Math.abs(x) + Math.abs(y) + Math.abs(z)) * (.5 + EPS);
      const p = x * ux + y * uy + z * uz, q = x * vx + y * vy + z * vz;
      axes[n++] = x; axes[n++] = y; axes[n++] = z;
      axes[n++] = Math.min(0, p, q) - m; axes[n++] = Math.max(0, p, q) + m;
    };
    axis(nx, ny, nz);
    const edge = (x, y, z) => { axis(0, z, -y); axis(-z, 0, x); axis(y, -x, 0); };
    edge(ux, uy, uz); edge(vx, vy, vz); edge(vx - ux, vy - uy, vz - uz);
    for (let j = y0; j <= y1; j++) for (let k = z0; k <= z1; k++) {
      const y = j + .5 - a[1], z = k + .5 - h - a[2], start = j * plane + k * w;
      next: for (let i = x0; i <= x1; i++) {
        if ((bins[start + i] & mask) === mask) continue;
        const x = i + .5 - h - a[0];
        for (let t = 0; t < n; t += 5) {
          const f = axes[t] * x + axes[t + 1] * y + axes[t + 2] * z;
          if (f < axes[t + 3] || f > axes[t + 4]) continue next;
        }
        bins[start + i] |= mask;
      }
    }
  }
  function box(b, fill = bit.solid, surface = bit.hull, group = 0, erase = 0) {
    if (![b.x, b.y, b.z, b.hx, b.hy, b.hz].every(Number.isFinite)) throw new Error('Invalid box');
    const pts = vertices(b);
    stats.bodies++;
    if (surface) for (const [a, b, c, d] of faces) {
      triangle(pts[a], pts[b], pts[c], surface, group);
      triangle(pts[a], pts[c], pts[d], surface, group);
    }
    if (!(fill || erase)) return;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const p of pts) for (let j = 0; j < 3; j++) {
      const mid = p[j] + (j === 1 ? 0 : h) - .5;
      lo[j] = Math.min(lo[j], Math.max(0, Math.ceil(mid - EPS)));
      hi[j] = Math.max(hi[j], Math.min(w - 1, Math.floor(mid + EPS)));
    }
    if (lo.some((v, j) => v > hi[j])) return;
    const planes = planesOf(pts);
    for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) {
      const start = j * plane + k * w;
      for (let i = lo[0]; i <= hi[0]; i++) {
        if (inside(planes, i + .5 - h, j + .5, k + .5 - h)) bins[start + i] = (bins[start + i] & ~erase) | fill;
      }
    }
  }
  return { stats, triangle, box };
}
