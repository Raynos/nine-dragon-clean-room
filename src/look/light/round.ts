// How far each lamp's light gets in every direction: a small square picture of distances, folded so that it covers the whole
// ball round the lamp (an octahedral map). It is worked out once a lamp, from the exact boxes, and then says for any point
// whether that lamp reaches it: for the cells of the light grids and, on the graphics chip, for the nearest 128.
import type { Boxes } from './boxes';

/** texels a side */
export const SIDE = 24;
export const TEXELS = SIDE * SIDE;

/** the direction of each texel's middle */
const WAYS = new Float32Array(TEXELS * 3);
for (let v = 0; v < SIDE; v++) for (let u = 0; u < SIDE; u++) {
  // (the outermost texels sit on the fold itself, so that a filtered read stays inside its own square)
  let x = (u / (SIDE - 1)) * 2 - 1, y = (v / (SIDE - 1)) * 2 - 1; const z = 1 - Math.abs(x) - Math.abs(y);
  if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1), b = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; y = b; }
  const l = Math.hypot(x, y, z), o = (v * SIDE + u) * 3; WAYS[o] = x / l; WAYS[o + 1] = y / l; WAYS[o + 2] = z / l;
}

/** the distances round a lamp, m; about 0.3 ms with a hundred boxes near it */
export function lookRound(boxes: Boxes, x: number, y: number, z: number, reach: number): Float32Array {
  const near = boxes.near(x - reach, y - reach, z - reach, x + reach, y + reach, z + reach), out = new Float32Array(TEXELS);
  for (let i = 0; i < TEXELS; i++) out[i] = boxes.ray(x, y, z, WAYS[i * 3], WAYS[i * 3 + 1], WAYS[i * 3 + 2], reach, near);
  return out;
}

/** the same picture, but of whatever says how far one gets that way: a room in a house is no box of the city's (src/zone/city/indoors.ts) */
export function roundOf(far: (dx: number, dy: number, dz: number) => number): Float32Array { const out = new Float32Array(TEXELS); for (let i = 0; i < TEXELS; i++) out[i] = far(WAYS[i * 3]!, WAYS[i * 3 + 1]!, WAYS[i * 3 + 2]!); return out; }

/** how much of a lamp reaches a point `dx, dy, dz` from it, 0 to 1. The shader does the same sum (near.ts). */
export function reaches(map: Float32Array, dx: number, dy: number, dz: number): number {
  const s = Math.abs(dx) + Math.abs(dy) + Math.abs(dz) || 1e-6; let x = dx / s, y = dy / s;
  if (dz < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1), b = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; y = b; }
  const u = (x * 0.5 + 0.5) * (SIDE - 1), v = (y * 0.5 + 0.5) * (SIDE - 1), i = Math.min(SIDE - 2, Math.floor(u)), j = Math.min(SIDE - 2, Math.floor(v)), f = u - i, g = v - j, o = j * SIDE + i;
  const far = (map[o] * (1 - f) + map[o + 1] * f) * (1 - g) + (map[o + SIDE] * (1 - f) + map[o + SIDE + 1] * f) * g, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  return Math.min(1, Math.max(0, 1 - (d - far - slack(d)) / (slack(d) + 0.1)));
}
/** m: how far behind the first hit a point still counts as lit. A texel is about 8 degrees wide. */
export const slack = (d: number): number => 0.12 + d * 0.07;
