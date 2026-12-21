// Fine surface detail for painted masonry and steel. A small periodic map
// packs pigment, runoff, cracks and relief. Bake it once so a phone pays
// two filtered samples instead of evaluating these features in the shader.
import * as T from 'three/webgpu';
import { rng } from './rng';

let saved: T.DataTexture | null = null;
export function weathering(): T.DataTexture {
  if (saved) return saved;
  const N = 512, count = N * N, mask = N - 1;
  const data = new Uint8ClampedArray(4 * count), random = rng(13931);
  const idx = (x: number, y: number) => 4 * (((y & mask) * N) + (x & mask));
  for (let k = 0; k < count * 4; k += 4) {
    const fine = (random() + random() - 1) * 57;
    data[k] = 132 + fine;
    data[k + 3] = 139 + fine + (random() - 0.5) * 34;
  }
  // Each region has its own ground. Scattered limestone and sand grains
  // sit in a softer binder, leaving isolated pits where they fell out.
  const dust = (n: number, min: number, max: number, amp: number) => {
    for (let i = 0; i < n; i++) {
      const x = random() * N, y = random() * N;
      const w = random.range(min, max), h = w * random.range(0.53, 1.21);
      const light = random.range(-amp * 1.16, amp), high = light * random.range(0.43, 1.24);
      for (let v = Math.floor(y - h); v <= y + h; v++) {
        const dy = (v - y) / h;
        for (let u = Math.floor(x - w); u <= x + w; u++) {
          const dx = (u - x) / w, fade = 1 - dx * dx - dy * dy;
          if (fade < 0) continue;
          const k = idx(u, v);
          data[k] += light * fade;
          data[k + 3] += high * fade;
        }
      }
    }
  };
  dust(270, 8, 29, 21);
  dust(2700, 2, 8, 39);
  dust(16800, 0.52, 2.15, 105);
  // Deposits from water running off a ledge, broken up where the render
  // resists it. Group a broad stain with a few much narrower deposits.
  for (let i = 0; i < 160; i++) {
    const x = random() * N, y = random() * N;
    for (let line = 0; line < 4; line++) {
      const length = random.range(32, 243), start = x + random.range(-4, 4);
      const w = line === 0 ? random.range(3.5, 9.5) : random.range(0.65, 2.7);
      const opacity = line === 0 ? 47 : random.range(36, 128);
      let drift = 0;
      for (let j = 0; j < length; j++) {
        drift += (random() - 0.5) * 0.19;
        const cx = start + drift, a = opacity * (1 - j / length) * Math.min(1, j / 6) * (0.72 + random() * 0.5);
        for (let u = Math.floor(cx - w); u <= cx + w; u++) {
          const t = 1 - Math.abs(u - cx) / w;
          if (t > 0) data[idx(u, Math.floor(y - j)) + 1] += a * t;
        }
      }
    }
  }
  // Branching hairline fractures. Their pigment and height both recess.
  const split = (x: number, y: number, angle: number, n: number, strength: number) => {
    let a = angle;
    for (let i = 0; i < n; i++) {
      if (i % 8 === 0) a = angle + random.range(-0.64, 0.64);
      const step = a + random.range(-0.41, 0.41);
      x += Math.cos(step); y += Math.sin(step);
      if (strength > 100 && random() < 0.034) split(x, y, a + random.range(0.72, 1.3) * (random() < 0.5 ? -1 : 1), random.int(8, 41), 89);
      const t = strength * Math.min(1, i / 9, (n - i) / 12);
      for (let v = Math.floor(y); v < y + 1; v++) for (let u = Math.floor(x); u < x + 1; u++) {
        const k = idx(u, v), weight = t * (1 - Math.abs(x - u)) * (1 - Math.abs(y - v));
        data[k + 2] += weight; data[k + 3] -= weight * 0.76;
      }
    }
  };
  for (let i = 0; i < 17; i++) split(random() * N, random() * N, random() * Math.PI * 2, random.int(34, 175), random.range(125, 255));
  const out = saved = new T.DataTexture(new Uint8Array(data.buffer), N, N);
  out.name = 'Mineral, runoff, fissure and relief';
  out.wrapS = out.wrapT = T.RepeatWrapping;
  out.minFilter = T.LinearMipmapLinearFilter;
  out.magFilter = T.LinearFilter;
  out.generateMipmaps = true;
  out.needsUpdate = true;
  return out;
}
