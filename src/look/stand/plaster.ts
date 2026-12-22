// Old white plaster in the sun, as one skin: grey-black runs under every sill, rust under every iron, damp from the ground,
// and stains as large as rooms. All of it is colour in the corners of a fine grid: no picture of its own, no draw more.
import type { Shape } from '../parts/shape';
import { dice, type RGB } from './street';

/** Something on the wall that water runs from: its two ends and its height. `rust` is how much of the run is iron, 0 to 1. */
export interface Drip { x0: number; x1: number; y: number; long: number; rust?: number }

/** Smooth chance, 0 to 1, in two directions. */
export function clouds(r: () => number): (x: number, y: number) => number {
  const grid = Array.from({ length: 4096 }, () => r()), cell = (x: number, y: number): number => grid[(x & 63) + (y & 63) * 64];
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (cell(i, j) * (1 - u) + cell(i + 1, j) * u) * (1 - v) + (cell(i, j + 1) * (1 - u) + cell(i + 1, j + 1) * u) * v; };
}

// (the scan is cream: white has to lean to blue)
const WHITE: RGB = [1.6, 1.72, 1.96], WARM: RGB = [1.5, 1.42, 1.3], SOOT: RGB = [.2, .215, .24], RUST: RGB = [.95, .46, .24];
/** The colour of the wall at one spot, and nothing else: so that a test can ask for it. */
export function stainAt(x: number, y: number, high: number, drips: readonly Drip[], soft: (x: number, y: number) => number, [white, warmer]: readonly [RGB, RGB] = [WHITE, WARM], old = 1): RGB {
  let black = Math.max(0, soft(x * 5.5 + 31, y * .22) * .5 + soft(x * 17 + 3, y * .3) * .5 - .5) * 2 * Math.max(.25, 1 - (high - y) / 9), iron = 0;
  for (const d of drips) {
    const down = d.y - y; if (down < 0 || down > d.long * 6) continue;
    // (a run is widest at its sill and thins out below; the ends of a sill drip most)
    const side = Math.max(0, d.x0 - x, x - d.x1); if (side > .12) continue;
    const end = Math.max(0, 1 - Math.min(Math.abs(x - d.x0), Math.abs(x - d.x1)) / .22), strand = soft(x * 10 + d.y * 7, y * .3 + d.x0) * .55 + soft(x * 25 + d.y * 3, y * .5) * .45, much = Math.min(1, Math.max(0, strand * 2.4 - .7 + end * .55)) * Math.exp(-down / (d.long * (.5 + strand * 1.5))) * (1 - side / .12), k = d.rust ?? 0;
    black = Math.max(black, much * (1 - k)); iron = Math.max(iron, much * k);
  }
  const damp = Math.max(0, 1 - y / 3.2) * (.35 + soft(x * 2.3, y * 1.6 + 9) * .75), room = soft(x * .55 + 5, y * .42) * .7 + soft(x * 1.9, y * 1.5 + 20) * .3, warm = Math.min(1, Math.max(0, (room - .42) * 2.6)), grain = .9 + soft(x * 13, y * 12) * .2, soot = Math.min(.92, (black * .95 + damp * .6 + Math.max(0, .36 - room) * 1.1) * old), rust = Math.min(.9, iron);
  return [0, 1, 2].map((c) => { const wall = (white[c] * (1 - warm) + warmer[c] * warm) * grain, wet = wall * (1 - soot) + SOOT[c] * soot; return wet * (1 - rust) + RUST[c] * rust; }) as unknown as RGB;
}

/** A plastered wall facing +z, from x 0 to `wide` and from the ground to `high`. */
export function plaster(s: Shape, o: { wide: number; high: number; seed: number; drips: readonly Drip[]; /** metres between two points across; down it is two and a half times that */ step?: number; /** the paint, and what the sun has made of it here and there */ paint?: readonly [RGB, RGB]; /** no ground under it, so no damp: how high its foot is */ foot?: number; /** how much soot and damp it has gathered, 1 is a wall in the rain's way */ old?: number; /** the surface under the paint */ scan?: string }): void {
  const soft = clouds(dice(o.seed)), nx = Math.ceil(o.wide / (o.step ?? .036)), ny = Math.ceil(o.high / ((o.step ?? .036) * 2.5)), ids: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = o.wide * i / nx, y = o.high * j / ny, up = y + (o.foot ?? 0); ids.push(s.point([x, y, 0], [0, 0, 1], x, y, { scan: o.scan ?? 'concrete-stained', tint: stainAt(x, up, o.high + (o.foot ?? 0), o.drips, soft, o.paint, o.old), grime: .3 }, o.high - y, y)); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; s.tri(ids[a], ids[a + 1], ids[b + 1]); s.tri(ids[a], ids[b + 1], ids[b]); }
}
