// Seeded random numbers and small scalar helpers. No three.js here.

export type Rng = () => number;

/** mulberry32: a fast seeded generator, the same stream on every machine. */
export function rng(seed: number): Rng {
  let a = (seed | 0) ^ 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Roughly normal in [-1, 1], centred on 0. */
export const bell = (r: Rng) => (r() + r() + r()) / 1.5 - 1;
export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sat = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** Smoothstep with ordered edges; reversed edges give the falling ramp. */
export function ss(a: number, b: number, x: number) {
  if (a === b) return x < a ? 0 : 1;
  const t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export const gauss = (x: number, c: number, w: number) => Math.exp(-((x - c) * (x - c)) / (w * w));

/** Smooth curve through sorted keys [x, y] (Catmull-Rom tangents, clamped ends). */
export function spl(keys: ReadonlyArray<readonly [number, number]>, x: number): number {
  const n = keys.length;
  if (x <= keys[0][0]) return keys[0][1];
  if (x >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (i < n - 2 && x > keys[i + 1][0]) i++;
  const [x0, y0] = keys[i], [x1, y1] = keys[i + 1];
  const h = x1 - x0;
  // keys out of order or doubled have no slope: step, and never hand back a number that is not one
  if (!(h > 1e-9)) return y1;
  const t = (x - x0) / h, flat = (y1 - y0) / h, w0 = i > 0 ? x1 - keys[i - 1][0] : 0, w1 = i < n - 2 ? keys[i + 2][0] - x0 : 0;
  const m0 = w0 > 1e-9 ? (y1 - keys[i - 1][1]) / w0 : flat;
  const m1 = w1 > 1e-9 ? (keys[i + 2][1] - y0) / w1 : flat;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1;
}

/** Cheap value noise, 1D to 3D, in [-1, 1]; tileable when period is given. */
function h3(x: number, y: number, z: number, s: number) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177) ^ Math.imul(s | 0, 1103515245);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
}
export function noise3(x: number, y: number, z: number, seed = 0, period = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const m = (a: number) => (period ? ((a % period) + period) % period : a);
  const x0 = m(xi), x1 = m(xi + 1), y0 = m(yi), y1 = m(yi + 1), z0 = m(zi), z1 = m(zi + 1);
  const a = lerp(lerp(h3(x0, y0, z0, seed), h3(x1, y0, z0, seed), u), lerp(h3(x0, y1, z0, seed), h3(x1, y1, z0, seed), u), v);
  const b = lerp(lerp(h3(x0, y0, z1, seed), h3(x1, y0, z1, seed), u), lerp(h3(x0, y1, z1, seed), h3(x1, y1, z1, seed), u), v);
  return lerp(a, b, w);
}
export function fbm(x: number, y: number, z: number, oct = 4, seed = 0, period = 0): number {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * noise3(x * f, y * f, z * f, seed + i * 17, period ? period * f : 0);
    a *= 0.5; f *= 2;
  }
  return s;
}
