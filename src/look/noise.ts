// One tileable noise texture, baked on the CPU at load and read by every surface.
// A texture fetch is far cheaper on a phone than fractal noise in the shader.
//   R  fbm, 8 cells a tile        stains, tone
//   G  fbm, 3 cells a tile        big patches (peeling, damp)
//   B  streaks, stretched along v drips when read with a squashed v
//   A  cellular F1, 14 cells      pits, speckle, chips
import * as THREE from 'three/webgpu';

function lattice(seed: number, n: number): Float32Array {
  const t = new Float32Array(n * n);
  let a = seed >>> 0;
  for (let i = 0; i < t.length; i++) {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    t[i] = ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  }
  return t;
}

/** Periodic value noise: `px`, `py` lattice cells across the unit square. */
function valueNoise(lat: Float32Array, n: number, x: number, y: number, px: number, py: number): number {
  const fx = x * px, fy = y * py;
  const x0 = Math.floor(fx), y0 = Math.floor(fy);
  const tx = fx - x0, ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const X0 = ((x0 % px) + px) % px, X1 = (X0 + 1) % px, Y0 = ((y0 % py) + py) % py, Y1 = (Y0 + 1) % py;
  const a = lat[(Y0 % n) * n + (X0 % n)], b = lat[(Y0 % n) * n + (X1 % n)];
  const c = lat[(Y1 % n) * n + (X0 % n)], d = lat[(Y1 % n) * n + (X1 % n)];
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbm(lats: Float32Array[], x: number, y: number, px: number, py: number, oct: number): number {
  let v = 0, amp = 0.5, norm = 0;
  for (let o = 0; o < oct; o++) {
    v += valueNoise(lats[o], 64, x, y, px << o, py << o) * amp;
    norm += amp;
    amp *= 0.5;
  }
  return v / norm;
}

export const NOISE_SIZE = 256;

/** the same every time, and 50 ms to work out: once for the page */
let pixels: Uint8Array<ArrayBuffer> | null = null;
function noisePixels(): Uint8Array<ArrayBuffer> {
  if (pixels) return pixels;
  const N = NOISE_SIZE;
  const data = new Uint8Array(N * N * 4);
  const lr = [1, 2, 3, 4, 5].map(s => lattice(s * 7919, 64));
  const lg = [6, 7, 8, 9, 10].map(s => lattice(s * 7919, 64));
  const lb = [11, 12, 13, 14].map(s => lattice(s * 7919, 64));
  // cellular feature points, 14 x 14 cells
  const C = 14;
  const fp = lattice(991, 64);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = i / N, y = j / N;
      const r = fbm(lr, x, y, 8, 8, 5);
      const g = fbm(lg, x, y, 3, 3, 5);
      // streaks: fine across, long along
      const b = fbm(lb, x, y, 48, 3, 3) * 0.75 + fbm(lb, x + 0.37, y, 12, 2, 2) * 0.25;
      // F1 distance to the nearest feature point, periodic
      const cx = Math.floor(x * C), cy = Math.floor(y * C);
      let f1 = 9;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const gx = cx + dx, gy = cy + dy;
        const wx = ((gx % C) + C) % C, wy = ((gy % C) + C) % C;
        const px = gx + fp[wy * 64 + wx], py = gy + fp[(wy + 20) * 64 + wx + 20];
        const d = Math.hypot(x * C - px, y * C - py);
        if (d < f1) f1 = d;
      }
      const k = (j * N + i) * 4;
      // stretch the fbm channels a little: they bunch round 0.5
      data[k] = Math.max(0, Math.min(255, ((r - 0.5) * 1.9 + 0.5) * 255));
      data[k + 1] = Math.max(0, Math.min(255, ((g - 0.5) * 2.1 + 0.5) * 255));
      data[k + 2] = Math.max(0, Math.min(255, ((b - 0.5) * 2.0 + 0.5) * 255));
      data[k + 3] = Math.max(0, Math.min(255, f1 * 255));
    }
  }
  return (pixels = data);
}

export function bakeNoise(): THREE.DataTexture {
  const N = NOISE_SIZE, tex = new THREE.DataTexture(noisePixels(), N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
