// Night in the grey: every lit window, lamp and sign of a place, gathered once into a coarse 3D grid that the
// shader reads. Any number of lamps costs a phone two texture reads. Walls stop light (a 1 m grid of what is solid).
import * as THREE from 'three/webgpu';
import { LIT, type Part, type Shade } from './build';

const CELL = 2;
/** colour, strength, reach (m) */
const GLOW: Partial<Record<Shade, readonly [number, number, number, number, number]>> = {
  warm: [1, 0.62, 0.28, 2.6, 8], cold: [0.75, 0.93, 1, 4.2, 12], glow: [1, 0.24, 0.12, 5, 11], lamp: [1, 0.7, 0.4, 9, 13], sign: [1, 0.78, 0.48, 6, 11],
};
export interface Night { light: THREE.Data3DTexture; way: THREE.Data3DTexture; min: THREE.Vector3; size: THREE.Vector3; ms: number; lamps: number }

export function night(parts: readonly Part[], dim: (p: Part) => number = () => 1): Night {
  const t0 = performance.now(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) if (!p.rot && LIT.has(p.shade)) [p.x, p.y, p.z].forEach((v, k) => { min[k] = Math.min(min[k], v - 8); max[k] = Math.max(max[k], v + 8); });
  const n = min.map((v, k) => Math.ceil((max[k] - v) / CELL)), [nx, ny, nz] = n, at = (i: number, j: number, k: number): number => (k * ny + j) * nx + i;
  // what stops light: 1 m voxels under every thing of some size
  const s = n.map((v) => v * CELL), solid = new Uint8Array(s[0] * s[1] * s[2]), sa = (i: number, j: number, k: number): number => (k * s[1] + j) * s[0] + i;
  for (const p of parts) {
    if (p.soft || p.ghost || p.drum || p.rot || LIT.has(p.shade)) continue;
    if ([p.hx, p.hy, p.hz].filter((h) => h > 0.45).length < 2) continue;
    const lo = [p.x - p.hx, p.y - p.hy, p.z - p.hz].map((v, k) => Math.max(0, Math.ceil(v - min[k] - 0.5 - 0.3))), hi = [p.x + p.hx, p.y + p.hy, p.z + p.hz].map((v, k) => Math.min(s[k] - 1, Math.floor(v - min[k] - 0.5 + 0.3)));
    for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) solid[sa(i, j, k)] = 1;
  }
  const sum = new Float32Array(nx * ny * nz * 3), dir = new Float32Array(nx * ny * nz * 3);
  let lamps = 0;
  for (const p of parts) {
    const g = p.ghost ? undefined : GLOW[p.shade];
    if (!g) continue;
    const area = 4 * Math.max(p.hx * p.hy, p.hy * p.hz, p.hx * p.hz), d = dim(p), pow = g[3] * Math.min(3, p.shade === 'lamp' ? 1 : 0.35 + area / 4) * d, reach = g[4];
    if (pow <= 0) continue;
    lamps++;
    const c = [p.x, p.y, p.z], lo = c.map((v, k) => Math.max(0, Math.floor((v - reach - min[k]) / CELL))), hi = c.map((v, k) => Math.min(n[k] - 1, Math.floor((v + reach - min[k]) / CELL)));
    for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) {
      const x = min[0] + (i + 0.5) * CELL - c[0], y = min[1] + (j + 0.5) * CELL - c[1], z = min[2] + (k + 0.5) * CELL - c[2], r2 = x * x + y * y + z * z, r = Math.sqrt(r2);
      if (r > reach) continue;
      let free = true;
      for (let t = 1.3; t < r - 0.7 && free; t += 0.8) free = !solid[sa(Math.floor(c[0] + (x * t) / r - min[0]), Math.floor(c[1] + (y * t) / r - min[1]), Math.floor(c[2] + (z * t) / r - min[2]))];
      if (!free) continue;
      const e = (pow / (r2 + 2.2)) * (1 - (r / reach) ** 2) ** 2, o = at(i, j, k) * 3;
      for (let q = 0; q < 3; q++) sum[o + q] += e * g[q];
      if (r > 1e-3) { dir[o] -= (x / r) * e; dir[o + 1] -= (y / r) * e; dir[o + 2] -= (z / r) * e; }
    }
  }
  // a cell inside a wall takes after its free neighbours, or the wall would draw its own dark on its face
  const inWall = (i: number, j: number, k: number): boolean => solid[sa(i * 2, j * 2, k * 2)] + solid[sa(i * 2 + 1, j * 2 + 1, k * 2 + 1)] + solid[sa(i * 2 + 1, j * 2, k * 2)] + solid[sa(i * 2, j * 2, k * 2 + 1)] + solid[sa(i * 2, j * 2 + 1, k * 2)] >= 4;
  const A = new Uint16Array(nx * ny * nz * 4), B = new Uint8Array(nx * ny * nz * 4), h = THREE.DataUtils.toHalfFloat;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const o = at(i, j, k); let r = [sum[o * 3], sum[o * 3 + 1], sum[o * 3 + 2]], d = [dir[o * 3], dir[o * 3 + 1], dir[o * 3 + 2]];
    if (inWall(i, j, k)) {
      r = [0, 0, 0]; d = [0, 0, 0]; let c = 0;
      for (const [a, b, e] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const x = i + a, y = j + b, z = k + e; if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz || inWall(x, y, z)) continue; const q = at(x, y, z) * 3; c++; for (let m = 0; m < 3; m++) { r[m] += sum[q + m]; d[m] += dir[q + m]; } }
      if (c) { r = r.map((v) => v / c); d = d.map((v) => v / c); }
    }
    const lum = (r[0] + r[1] + r[2]) / 2 || 1, l = Math.max(1e-6, lum, Math.hypot(d[0], d[1], d[2]));
    for (let q = 0; q < 3; q++) { A[o * 4 + q] = h(Math.min(60, r[q])); B[o * 4 + q] = Math.round((d[q] / l) * 127 + 128); }
    A[o * 4 + 3] = h(1); B[o * 4 + 3] = 255;
  }
  const tex = (data: Uint16Array | Uint8Array, type: THREE.TextureDataType): THREE.Data3DTexture => { const t = new THREE.Data3DTexture(data as any, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = type; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 4; t.needsUpdate = true; return t; };
  return { light: tex(A, THREE.HalfFloatType), way: tex(B, THREE.UnsignedByteType), min: new THREE.Vector3(...(min as [number, number, number])), size: new THREE.Vector3(nx * CELL, ny * CELL, nz * CELL), ms: performance.now() - t0, lamps };
}
