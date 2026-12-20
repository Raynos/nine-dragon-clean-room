import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three/webgpu';
import { hash2 } from '../../core/rng';
import { smooth } from './footing';

/** Sample the head's own surface coordinates. The temple bars and the tabby M
 * break into short, irregular hairs at the edges, following the cheek. */
function marking(x: number, y: number, z: number) {
  if (z < 0.06) return 1;
  const width = 0.053 + 0.018 * Math.sin(y * 42 + x * 28);
  const a = Math.abs(x);
  const line = (k: number) => 1 - smooth((Math.abs(k) - width * 0.42) / width);
  let ink = 0;
  if (y > 0.22) {
    const sweep = y - 0.29;
    ink = Math.max(line(a - 0.067 - 0.18 * sweep), line(a - 0.29 - 0.23 * sweep), line(a - 0.57 + 0.22 * sweep)) * smooth((y - 0.22) / 0.23);
  }
  if (a > 0.39) {
    const rise = Math.pow(a - 0.42, 2);
    const cheek = Math.max(line(y + 0.083 - 0.84 * rise), line(y + 0.237 - 0.62 * rise), 0.5 * line(y + 0.359 - 0.34 * rise));
    ink = Math.max(ink, cheek * smooth((a - 0.39) / 0.24));
  }
  const rim = 1 - smooth((Math.hypot((a - 0.42) / 0.265, (y - 0.117) / 0.211) - 0.47) * 1.3);
  return Math.max(0.17, 1 - 0.73 * Math.max(ink, rim * 0.72));
}

/** A tile of short, overlapping guard hairs. The loft UVs run down the limbs
 * and along the spine. Mips keep the hairs from sparkling in the street view. */
export function fur() {
  const size = 256,
    mask = size - 1;
  const data = new Uint8Array(4 * size * size);
  const paint = (x: number, y: number, k: number, a: number) => {
    const offset = 4 * ((x & mask) + (y & mask) * size);
    data[offset] += Math.round((k - data[offset]) * a);
  };
  for (let i = 0; i < size * size; i++) data[4 * i] = 231;
  for (let i = 0; i < 14800; i++) {
    const x = hash2(5312, i) * size,
      y = hash2(8103, i) * size;
    const len = 4 + Math.floor(hash2(192, i) * 19);
    const a = hash2(217, i),
      warp = 3.6 * Math.sin(x * 0.123 + y * 0.0245) + (a - 0.5) * 5;
    const value = a > 0.51 ? 255 : 64 + 104 * hash2(67, i);
    for (let j = 0; j < len; j++) {
      const t = j / len,
        px = x + warp * t + Math.sin(Math.PI * t) * 0.7;
      const k = Math.floor(px),
        f = px - k;
      const strength = (0.5 + 0.5 * a) * (1 - t * t);
      paint(k, Math.floor(y) + j, value, strength * (1 - f));
      paint(k + 1, Math.floor(y) + j, value, strength * f);
    }
  }
  for (let i = 0; i < data.length; i += 4) {
    data[i + 1] = data[i + 2] = data[i];
    data[i + 3] = 255;
  }
  const atlas = new Uint8Array(size * size * 8);
  for (let y = 0; y < size; y++) {
    const t = Math.PI * ((y + 0.5) / size - 0.5);
    const h = Math.sin(t),
      radius = Math.cos(t);
    for (let x = 0; x < size; x++) {
      const src = 4 * (y * size + x),
        dst = 4 * (2 * y * size + x);
      const a = (Math.PI * 2 * (x + 0.5)) / size;
      const value = data[src];
      const warp = (value - 194) * 0.00056;
      const m = marking(radius * Math.sin(a) + warp, h + warp * 0.54, radius * Math.cos(a));
      for (let i = 0; i < 3; i++) {
        atlas[dst + i] = value;
        atlas[dst + size * 4 + i] = Math.round(m * value);
      }
      atlas[dst + 3] = atlas[dst + size * 4 + 3] = 255;
    }
  }
  const map = new DataTexture(atlas, size * 2, size);
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
