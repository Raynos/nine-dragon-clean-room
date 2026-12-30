import * as THREE from 'three/webgpu';

/** Horizontal and vertical extent in metres of one discharge. */
export const SPAN = 1536;
export const TILE = 512;
const SCALE = TILE / SPAN, SIZE = TILE * 2;

/** Trace the paths once, under cover of loading. Four independent sets of
 * channels, at 3 m per texel. Each mip integrates the same energy over a
 * wider cone, for diffusion in rain and in the lower cloud. */
export function channels(): THREE.DataTexture {
  const flux = new Uint8Array(SIZE * SIZE);
  for (let i = 0; i < 4; i++) trace(flux, (i % 2) * TILE + (i >> 1) * SIZE * TILE, 2793 + 673 * i);
  const field = new THREE.DataTexture(flux, SIZE, SIZE, THREE.RedFormat);
  field.name = 'lightning channels';
  field.generateMipmaps = true;
  field.minFilter = THREE.LinearMipmapLinearFilter;
  field.magFilter = THREE.LinearFilter;
  field.needsUpdate = true;
  return field;
}

function trace(flux: Uint8Array, offset: number, seed: number): void {
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const swing = () => next() + next() - 1;

  // A single footprint at joints, independent of the direction or the
  // number of leader steps meeting there. The hot core must stay visible
  // even when it passes between two texel centres.
  function mark(x: number, y: number, power: number): void {
    const u = TILE / 2 + x * SCALE, v = y * SCALE;
    const ix = Math.floor(u), iy = Math.floor(v);
    for (let b = iy - 1; b <= iy + 2; b++) for (let a = ix - 1; a <= ix + 2; a++) {
      const dx = a - u, dy = b - v, h = Math.max(0, 1 - .31 * (dx * dx + dy * dy));
      const j = offset + b * SIZE + a;
      flux[j] = Math.max(flux[j], power * h * h);
    }
  }

  // Steps cluster around 4–6 m, usually within 30 degrees of the last
  // direction (Scientific Reports 7, 3457). Keep the slowly wandering
  // field direction separate from the erratic jumps of the leader.
  function branch(x: number, y: number, toward: number, length: number, level: number, power: number): void {
    let drift = 0;
    for (let left = length; left > 0;) {
      const step = 2 + 5.6 * next();
      drift = drift * .956 + swing() * .29;
      const home = level ? toward : -Math.atan2(x, Math.max(88, y * .51));
      const a = home + drift + swing() * 1.22;
      const dx = Math.sin(a) * step, dy = -Math.cos(a) * step;
      const edge = Math.min(y, SPAN - y, SPAN / 2 - Math.abs(x));
      if (edge < 48) break;
      const taper = Math.min(1, (edge - 48) / 64, left / (length * .27));
      const v = power * taper;
      const count = Math.ceil(step * SCALE * 2.1);
      for (let j = 0; j < count; j++) mark(x + dx * j / count, y + dy * j / count, v);
      x += dx; y += dy; left -= step;
      // Only the path reaching the ground carries the return current.
      // Most side leaders stop after a few tens of metres.
      if (level < 3 && y > 154 && next() < (level ? .064 : .072)) {
        const side = next() < .5 ? -1 : 1;
        const extent = (72 + next() ** 1.6 * 584) * (level ? .35 : 1);
        branch(x, y, .32 * a + side * (.48 + next() * 1.15), extent, level + 1, v * (.17 + next() * .16));
      }
    }
  }
  branch(swing() * 230, 1454, 0, 2370, 0, 255);
}
