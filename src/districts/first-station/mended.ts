// The floor, as those who live on it have left it: slabs that broke and were filled with what there was, slate or brick, and a hopping game in chalk before
// the tables. All of it lies flat (7 mm), so nobody stumbles over it: drawn, and not solid.
import { hash2 } from '../../core/rng';
import type { Set4 } from '../../look/hall/build';
import type { Paint } from '../../look/hall/paints';
import { FLOOR as F } from './where';

const JOINT: Paint = { scan: 'concrete-dark', tint: [0.16, 0.14, 0.12], wet: 0.2, grime: 1 }, CHALK: Paint = { scan: 'plain', tint: [0.5, 0.47, 0.4] }, CHIP: Paint = { scan: 'roof-tiles', tint: [0.6, 0.3, 0.2] };
/** the middle of each, how wide and how deep (m) */
const SLATE = [[-68, -12.5, 1.1, 0.72], [-66.95, -19.3, 0.86, 0.86], [-64.4, -7.1, 0.95, 0.7], [-67.6, -29.4, 1.15, 0.8], [-58.7, -11.9, 0.9, 0.74], [-71.9, -21.2, 0.8, 1.05]] as const;
const BRICK = [[-66.7, -9.1, 1.25, 0.84], [-68.2, -23, 1, 0.96], [-58.3, -20.2, 1.25, 0.72], [-67.1, -37.6, 1.25, 0.96]] as const;

/** one square of the game, its four lines each a little short, and gone where most feet land */
function square(s: Set4, x: number, z: number, n: number): void {
  const a = 0.21, t = 0.014, line = (x0: number, z0: number, x1: number, z1: number): void => s.shape.box([x0, F, z0], [x1, F + 0.007, z1], CHALK);
  for (const [k, side] of [-1, 1].entries()) {
    const worn = 0.05 + 0.12 * hash2(n, k), at = (hash2(n, k + 4) - 0.5) * 0.2, e = side * a;
    line(x - a, z + e - t, x + at - worn / 2, z + e + t); line(x + at + worn / 2, z + e - t, x + a, z + e + t);
    line(x + e - t, z - a, x + e + t, z + at - worn / 2); line(x + e - t, z + at + worn / 2, x + e + t, z + a);
  }
}
export function mended(s: Set4): void {
  for (const [i, [x, z, w, d]] of SLATE.entries()) { const g = 0.8 + 0.3 * hash2(i, 31); s.shape.box([x - w / 2 - 0.025, F, z - d / 2 - 0.025], [x + w / 2 + 0.025, F + 0.003, z + d / 2 + 0.025], JOINT); s.shape.box([x - w / 2, F, z - d / 2], [x + w / 2, F + 0.007, z + d / 2], { scan: 'concrete-stained', tint: [0.4 * g, 0.47 * g, 0.55 * g], wet: 0.35, grime: 0.5 }); }
  for (const [i, [x, z, w, d]] of BRICK.entries()) {
    s.shape.box([x - w / 2 - 0.02, F, z - d / 2 - 0.02], [x + w / 2 + 0.02, F + 0.003, z + d / 2 + 0.02], JOINT);
    for (let r = 0; r * 0.12 < d - 0.05; r++) for (let c = r % 2 ? -0.5 : 0; c * 0.25 < w - 0.05; c++) { const g = 0.7 + 0.5 * hash2(r * 13 + c * 2, i + 40), a = Math.max(0, c * 0.25), b = Math.min(w, c * 0.25 + 0.238); s.shape.box([x - w / 2 + a, F, z - d / 2 + r * 0.12], [x - w / 2 + b, F + 0.007, z - d / 2 + r * 0.12 + 0.108], { scan: 'concrete-cast', tint: [0.6 * g, 0.29 * g, 0.19 * g], wet: 0.1, grime: 0.6 }); }
  }
  // one, one, two, one, two, one: from where he arrives towards the tables
  let n = 0; for (const [row, wide] of [1, 1, 2, 1, 2, 1].entries()) for (let k = 0; k < wide; k++) square(s, -70.3 + (wide === 2 ? (k ? 0.225 : -0.225) : 0), -6.7 - row * 0.46, n++);
  // the piece of tile they throw
  s.shape.box([-70.13, F, -7.72], [-70.02, F + 0.022, -7.64], CHIP);
}
