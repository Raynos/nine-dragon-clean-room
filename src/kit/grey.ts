// Short words for building a grey room.
import type { Solid, Tone } from '../core/place';
export const block = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Tone = 'wall'): Solid => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, tone });
/** steps up along one way: `n` of them, `rise` each and `run` deep, from x, z at the height y; `wide` each side of the middle */
export function steps(x: number, y: number, z: number, way: 'x' | '-x' | 'z' | '-z', n: number, rise: number, run: number, wide: number): Solid[] {
  return Array.from({ length: n }, (_, i) => {
    const a = i * run, b = (i + 1) * run + 0.01, top = y + rise * (i + 1), s = way[0] === '-' ? -1 : 1, lo = Math.min(s * a, s * b), hi = Math.max(s * a, s * b);
    return way.endsWith('x') ? block(x + lo, x + hi, y - 0.5, top, z - wide, z + wide, 'floor') : block(x - wide, x + wide, y - 0.5, top, z + lo, z + hi, 'floor');
  });
}
