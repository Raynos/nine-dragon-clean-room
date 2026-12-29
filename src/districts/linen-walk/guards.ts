// On foot the old drop has an extra guard above its iron railing. Only the
// places where a new walk crosses that guard are open. Leave the guard below
// the deck so an ordinary leap from Tower Road is still caught by it.
import type { Solid } from '../../core/place';
import { FIRST, starts } from './site';

const crossings = [
  ...starts.map(z => ({ z, half: 1.275, floor: FIRST, top: FIRST + 3.18 })),
  { z: -119.35, half: .94, floor: 331.5, top: Infinity },
];

export function openCrossings(b: Solid): Solid[] {
  if (!b.edge || !b.rot || b.x < 128 || b.x > 129.2) return [b];
  const turn = 2 * Math.atan2(b.rot.y, b.rot.w), dx = Math.cos(turn), dz = -Math.sin(turn);
  if (dz < .95) return [b];
  const lo = b.y - b.hy, hi = b.y + b.hy, pieces: Solid[] = [];
  const part = (a: number, c: number, bottom: number, top: number): void => {
    if (c - a < .001 || top - bottom < .001) return;
    const t = (a + c) / 2;
    pieces.push({ ...b, x: b.x + dx * t, y: (bottom + top) / 2, z: b.z + dz * t,
      hx: (c - a) / 2, hy: (top - bottom) / 2 });
  };
  let last = -b.hx;
  for (const { z, half, floor, top } of crossings) {
    const a = Math.max(-b.hx, (z - half - b.z) / dz), c = Math.min(b.hx, (z + half - b.z) / dz);
    if (a >= c || floor >= hi || top <= lo) continue;
    part(last, a, lo, hi);
    part(a, c, lo, floor - .01);
    part(a, c, top, hi);
    last = c;
  }
  if (!pieces.length) return [b];
  part(last, b.hx, lo, hi);
  return pieces;
}
