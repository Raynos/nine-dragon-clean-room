// One cut of cloth, laid out before any folds. The large left panel wraps
// around the coat. The narrow right strip is the scarf. Four masks pick out
// silk thread, dark seams, bindings and the worn nap between them.
import * as T from 'three/webgpu';

let shared: T.DataTexture | undefined;
export function brocade() {
  if (shared) return shared;
  const w = 1024,
    h = 512,
    out = new Uint8Array(w * h * 4);
  const thread = (c: number, x: number, y: number, X: number, Y: number, diameter: number, k = 1) => {
    const r = diameter * 0.5,
      dx = X - x,
      dy = Y - y,
      L = Math.max(0.0001, dx * dx + dy * dy);
    for (let j = Math.max(0, Math.floor(Math.min(y, Y) - r - 1)); j <= Math.min(h - 1, Math.ceil(Math.max(y, Y) + r + 1)); j++)
      for (let i = Math.max(0, Math.floor(Math.min(x, X) - r - 1)); i <= Math.min(w - 1, Math.ceil(Math.max(x, X) + r + 1)); i++) {
        const t = Math.min(1, Math.max(0, ((i - x) * dx + (j - y) * dy) / L));
        const a = i - x - t * dx,
          b = j - y - t * dy,
          d = r + 0.55 - Math.sqrt(a * a + b * b);
        if (d > 0) {
          const at = (i + j * w) * 4 + c;
          out[at] = Math.max(out[at], Math.min(1, d) * k * 255);
        }
      }
  };
  const tape = (x: number, lo: number, hi: number, wide: number) => {
    thread(1, x, lo, x, hi, wide + 5, 0.97);
    thread(2, x, lo, x, hi, wide * 0.55, 0.71);
    for (const side of [-1, 1]) {
      const X = x + wide * 0.5 * side;
      thread(0, X, lo, X, hi, 1.45, 0.8);
      for (let i = lo + 3; i < hi - 4; i += 11) thread(0, X + side * 2.6, i, X + side * 2.6, i + 4, 1.23, 0.65);
    }
  };
  const scroll = (x: number, y: number, side: number, scale: number) => {
    let X = x,
      Y = y;
    for (let i = 1; i <= 28; i++) {
      const a = i * 0.284,
        r = (29 - i) * scale,
        u = x + side * Math.sin(a) * r,
        v = y + (29 - Math.cos(a) * (29 - i)) * scale;
      thread(0, X, Y, u, v, scale * 2.1 + 0.16, 0.83);
      X = u;
      Y = v;
    }
  };
  // The indigo hem is faced in oxide red. Cloud scrolls grow in opposite
  // pairs from a double gold cord just above the binding.
  thread(1, 3, 498, 866, 498, 29, 0.81);
  thread(2, 3, 505, 866, 505, 12);
  for (const y of [479, 484, 501]) thread(0, 3, y, 866, y, y === 484 ? 3 : 1.8, 0.87);
  for (const x of [10, 859]) tape(x, 0, 508, 12);
  for (const x of [222, 434, 646]) {
    thread(1, x, 0, x, 508, 13, 0.83);
    thread(0, x + 4, 24, x + 4, 501, 1.4, 0.7);
    thread(0, x - 4, 24, x - 4, 501, 1.4, 0.7);
  }
  for (let i = 0; i < 8; i++) {
    const x = 62 + i * 106;
    for (const side of [-1, 1]) {
      const X = x + side * 39;
      thread(0, x, 472, X, 452, 2.1, 0.88);
      thread(0, x, 466, X, 446, 1.25, 0.7);
      thread(0, x, 456, x + side * 11, 441, 2.07);
      thread(0, x + side * 11, 441, x, 423, 2.04);
      scroll(x + side * 24, 399, side, 0.88);
      scroll(x + side * 12, 385, -side, 0.39);
      thread(0, X, 451, X + side * 5, 424, 1.94, 0.81);
      for (let k = 0; k < 8; k++) {
        const u = x + side * (16 + k * 3);
        thread(0, u, 469 - k * 1.64, u + side * 2, 473 - k * 1.64, 1.41, 0.68);
      }
      for (let y = 368; y >= 130; y -= 47) {
        const d = (368 - y) / 47;
        thread(0, x + side * 34, y, x + side * 18, y - 8, 1.35, 0.41 - 0.059 * d);
        thread(0, x + side * 18, y - 8, x + side * 2, y + 4, 1.35, 0.41 - 0.059 * d);
      }
    }
    thread(2, x, 446, x, 431, 7, 0.91);
    thread(0, x, 440, x, 435, 2.1, 0.9);
  }
  // The scarf has a faded lozenge weave, a repaired edge and a knotted end.
  for (const x of [892, 1008]) tape(x, 0, 510, 6);
  for (let i = 0; i < 10; i++)
    for (const d of [-1, 1]) {
      const y = i * 42;
      thread(1, 950, y, 950 + d * 29, y + 21, 2.67, 0.53);
      thread(1, 950, y + 42, 950 + d * 29, y + 21, 2.67, 0.53);
      thread(0, 950, y + 2, 950 + d * 27, y + 21, 1.6, 0.32);
    }
  for (const y of [425, 435, 487, 498]) thread(0, 889, y, 1011, y, y === 435 ? 4 : 1.7, 0.82);
  for (let k = 0; k < 4; k++)
    for (const d of [-1, 1]) {
      const x = 908 + k * 28;
      thread(0, x, 441, x + d * 12, 462, 2);
      thread(0, x, 481, x + d * 12, 462, 2);
    }
  // Worn stitches disappear in small, correlated patches. The mip chain
  // keeps even the phone's thin threads from sizzling while running.
  let seed = 59142;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const k = (x + y * w) * 4,
        grain = (seed >>> 16) / 65536;
      const rub = 0.5 + 0.25 * Math.sin(y * 0.136 + x * 0.63) + 0.24 * Math.sin(x * 0.114 + y * 0.17);
      out[k] *= Math.min(1, 0.34 + grain * 0.55 + rub * 0.47);
      out[k + 3] = (grain * 0.53 + rub * 0.47) * 255;
    }
  shared = new T.DataTexture(out, w, h);
  shared.minFilter = T.LinearMipmapLinearFilter;
  shared.magFilter = T.LinearFilter;
  shared.generateMipmaps = true;
  shared.anisotropy = 4;
  shared.needsUpdate = true;
  return shared;
}
