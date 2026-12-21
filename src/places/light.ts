// Daylight in the grey, gathered once into a coarse 3D grid that the shader reads: the sky each spot can see, what
// the sunlit walls throw back, and every lamp and lit window. It costs a phone two texture reads, however many
// lamps there are. The sun itself, with its sharp shadows, is a real light (page.ts).
import * as THREE from 'three/webgpu';
import { LIT, type Part, type Shade, type Span } from './build';

const CELL = 2;
/** colour, strength, reach (m) */
/** by day a lamp is a small thing */
const LAMP = 0.42;
const GLOW: Partial<Record<Shade, readonly [number, number, number, number, number]>> = {
  warm: [1, 0.55, 0.22, 1.1, 6], dim: [1, 0.5, 0.2, 0.35, 4], cold: [0.72, 0.9, 1, 1.6, 8], jade: [0.5, 1, 0.68, 1.1, 7], rose: [1, 0.28, 0.14, 1.2, 7], glow: [1, 0.16, 0.07, 4.2, 11], gold: [1, 0.68, 0.22, 9, 20], lamp: [1, 0.58, 0.24, 8.5, 12], tube: [0.78, 0.94, 1, 7, 12], ember: [1, 0.3, 0.14, 8.5, 12], sign: [1, 0.72, 0.4, 4, 10],
};
/** small and bright: their power is their own, not their size's */
const BULB: ReadonlySet<Shade> = new Set<Shade>(['lamp', 'tube', 'ember']);
export interface Night { light: THREE.Data3DTexture; way: THREE.Data3DTexture; min: THREE.Vector3; size: THREE.Vector3; ms: number; lamps: number }

/** towards the sun: from the south-west, 60 degrees up (docs/v2/city-plan.json, sun) */
export const SUN = [-Math.SQRT1_2 * Math.cos(Math.PI / 3), Math.sin(Math.PI / 3), Math.SQRT1_2 * Math.cos(Math.PI / 3)] as const;
const SKY = [0.6, 0.78, 1.04], BOUNCE = [1.2, 1.08, 0.9], DIM = [0.13, 0.14, 0.16], RAYS = 26, FAR = 64;

/** the light as plain numbers: what the site's build works out and ships (ground/shade.ts) */
export interface Gathered { a: Uint16Array; b: Uint8Array; n: readonly [number, number, number]; min: readonly [number, number, number]; lamps: number; ms: number }
/** `within`: gather only there (a small place in a large one); what lies outside takes the light of the nearest edge */
/** `under`: a place in the dark: how much of the daylight that has no way in is left there, and how many times a lamp by day its lamps are,
 *  and how much brighter than elsewhere the sky looks from in there (under `top`) */
export interface Under { day: number; lamps: number; sky: number; top: number }
export function gather(parts: readonly Part[], dim: (p: Part) => number = () => 1, within?: readonly Span[], under: Under = { day: 1, lamps: 1, sky: 1, top: 0 }): Gathered {
  const deep = DIM.map((v) => v * under.day), [sky, bounce] = [SKY, BOUNCE].map((c) => c.map((v) => v * under.sky));
  const t0 = performance.now(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) if (!p.rot && !p.ghost) [[p.x, p.hx], [p.y, p.hy], [p.z, p.hz]].forEach(([v, h], k) => { min[k] = Math.min(min[k], v - h); max[k] = Math.max(max[k], v + h + (k === 1 ? 6 : 0)); });
  within?.forEach(([a, b], k) => { min[k] = Math.max(min[k], a); max[k] = Math.min(max[k], b); });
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
    const area = 4 * Math.max(p.hx * p.hy, p.hy * p.hz, p.hx * p.hz), d = dim(p) * under.lamps, pow = g[3] * Math.min(3, BULB.has(p.shade) ? 1 : 0.35 + area / 4) * d * (p.shade === 'gold' ? 1 : LAMP), reach = g[4];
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
  // sky and the light of sunlit walls: from every free cell, a handful of rays all round
  const [SX, SY, SZ] = s, sunny = new Uint8Array(SX * SY * SZ), seesSun = (i: number, j: number, k: number): boolean => {
    const o = sa(i, j, k); if (sunny[o]) return sunny[o] === 2;
    let x = i + 0.5 + SUN[0], y = j + 0.5 + SUN[1], z = k + 0.5 + SUN[2], free = true;
    while (free && x >= 0 && z >= 0 && x < SX && z < SZ && y < SY) { free = !solid[sa(x | 0, y | 0, z | 0)]; x += SUN[0]; y += SUN[1]; z += SUN[2]; }
    sunny[o] = free ? 2 : 1; return free;
  };
  const rays = Array.from({ length: RAYS }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / RAYS, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), G = 3 / RAYS;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (solid[sa(i * 2, j * 2, k * 2)] && solid[sa(i * 2 + 1, j * 2 + 1, k * 2 + 1)]) continue;
    const o = at(i, j, k) * 3, eyes = min[1] + j * CELL < under.top, SKY_ = eyes ? sky : SKY, BOUNCE_ = eyes ? bounce : BOUNCE;
    for (const [dx, dy, dz] of rays) {
      let x = i * 2 + 1, y = j * 2 + 1, z = k * 2 + 1, c = deep;
      for (let t = 0; t < FAR; t++) {
        const px = x, py = y, pz = z; x += dx; y += dy; z += dz;
        if (x < 0 || z < 0 || x >= SX || z >= SZ || y >= SY) { c = SKY_; break; } if (y < 0) break;
        if (solid[sa(x | 0, y | 0, z | 0)]) { if (t > 0 && seesSun(px | 0, py | 0, pz | 0)) c = BOUNCE_; break; }
      }
      for (let q = 0; q < 3; q++) sum[o + q] += c[q] * G;
      const e = ((c[0] + c[1] + c[2]) / 3) * G; dir[o] += dx * e; dir[o + 1] += dy * e; dir[o + 2] += dz * e;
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
  return { a: A, b: B, n: [nx, ny, nz], min: min as [number, number, number], lamps, ms: performance.now() - t0 };
}
export function nightOf(g: Gathered): Night {
  const [nx, ny, nz] = g.n;
  const tex = (data: Uint16Array | Uint8Array, type: THREE.TextureDataType): THREE.Data3DTexture => { const t = new THREE.Data3DTexture(data as any, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = type; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 4; t.needsUpdate = true; return t; };
  return { light: tex(g.a, THREE.HalfFloatType), way: tex(g.b, THREE.UnsignedByteType), min: new THREE.Vector3(...g.min), size: new THREE.Vector3(nx * CELL, ny * CELL, nz * CELL), ms: g.ms, lamps: g.lamps };
}
export const daylight = (parts: readonly Part[], dim?: (p: Part) => number, within?: readonly Span[], under?: Under): Night => nightOf(gather(parts, dim, within, under));
