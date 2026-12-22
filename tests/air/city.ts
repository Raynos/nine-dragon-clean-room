// A city that honestly stands, as large as the real one, to look for a needle in: towers, houses on their roofs, streets on
// piers, bridges, signs and lamps in a valley 500 m across. Nothing in it is meant to be looked at.
import { Heap } from '../../tools/air/shapes.ts';

/** `plots`: how many along each side. 14 makes about 9,000 pieces, 30 about 41,000 */
export function honestCity(plots: number): Heap {
  const heap = new Heap(), R = 256, ground = (x: number): number => Math.max(0, Math.abs(x) - 60) * 0.35, pos: number[] = [], idx: number[] = [], n = 128;
  for (let i = 0; i <= n; i++) for (let k = 0; k <= n; k++) { const x = (i / n) * 2 * R - R; pos.push(x, ground(x), (k / n) * 2 * R - R); }
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k; idx.push(a, a + 1, a + n + 1, a + n + 1, a + 1, a + n + 2); }
  heap.land(pos, idx);
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => { heap.box({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 }); };
  const pitch = (2 * R - 12) / plots;
  for (let i = 0; i < plots; i++) for (let k = 0; k < plots; k++) {
    const x = -R + 6 + (i + 0.5) * pitch, z = -R + 6 + (k + 0.5) * pitch, w = pitch * 0.3, y0 = Math.min(ground(x - w), ground(x + w)) - 1, storeys = 8 + ((i * 7 + k * 13) % 23), top = (s: number): number => y0 + 2 + s * 4;
    box(x - w, x + w, y0, top(0), z - w, z + w);
    for (let s = 0; s < storeys; s++) {
      box(x - w, x + w, top(s), top(s + 1), z - w, z + w);
      // a balcony, and a sign on it; a lamp on a chain under it
      box(x + w, x + w + 1.4, top(s), top(s) + 0.3, z - 2, z + 2); box(x + w + 1.2, x + w + 1.3, top(s) + 0.3, top(s) + 1.4, z - 1.5, z + 1.5);
      if (s) { box(x + w + 0.68, x + w + 0.72, top(s) - 0.8, top(s), z - 0.02, z + 0.02); box(x + w + 0.5, x + w + 0.9, top(s) - 1.1, top(s) - 0.8, z - 0.2, z + 0.2); }
    }
    box(x - w * 0.6, x + w * 0.4, top(storeys), top(storeys) + 5, z - w * 0.5, z + w * 0.5);
    // a covered bridge to the next tower along the valley, at the third floor
    if (k + 1 < plots) box(x - 2, x + 2, top(3), top(3) + 0.8, z + w, z + pitch - w);
  }
  return heap;
}
