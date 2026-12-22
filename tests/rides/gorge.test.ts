// The gorge that goes by the cable car: nothing of it may come through the car, and no house may hang in the air.
import { describe, expect, it } from 'vitest';
import { lineAt, outline, REAL, realCity, type Block } from '../../src/rides/cable-gorge';

/** how near a box comes to a car whose cabin floor is at `p` (m); the car is a box from its floor to its rope */
function near(b: Block, p: { x: number; y: number; z: number }): number {
  const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0); let least = Infinity;
  for (const x of [-2.6, 0, 2.6]) for (const z of [-8.7, -4.4, 0, 4.4, 8.7]) {
    const dx = p.x + x - b.x, dz = p.z + z - b.z, u = Math.max(0, Math.abs(dx * c + dz * s) - b.hx), w = Math.max(0, Math.abs(dz * c - dx * s) - b.hz), v = Math.max(0, b.y - b.hy - (p.y + 6.6), p.y - 0.7 - (b.y + b.hy));
    least = Math.min(least, Math.hypot(u, v, w));
  }
  return least;
}
const way = (): { x: number; y: number; z: number }[] => Array.from({ length: Math.floor(REAL / 4) + 1 }, (_, i) => { const { x, y, z } = lineAt(i * 4); return { x, y, z }; });
const sound = (b: Block): boolean => [b.x, b.y, b.z, b.hx, b.hy, b.hz].every(Number.isFinite) && b.hx > 0 && b.hy > 0 && b.hz > 0;

describe('the gorge by the cable car', () => {
  const real = realCity(), round = outline();
  it('finds a box that stands in the way', () => { const { x, y, z } = lineAt(200); expect(near({ x: x + 5, y, z, hx: 1, hy: 1, hz: 1 }, { x, y, z })).toBeLessThan(2); });
  it('keeps the drawn city out of the car all the way down', () => {
    const path = way(), hits = real.blocks.filter((b) => path.some((p) => near(b, p) < 4)).map((b) => [b.x, b.y, b.z, b.hx, b.hy, b.hz].map((n) => n.toFixed(1)).join(' ')); expect(hits).toEqual([]);
  });
  it('keeps what repeats clear of both cars', () => { expect(round.blocks.filter((b) => [0, 17.2].some((x) => near(b, { x, y: 0, z: b.z }) < 4))).toEqual([]); });
  it('has only sound boxes, and not too many', () => { for (const c of [real, round]) { expect(c.blocks.filter((b) => !sound(b)).slice(0, 3)).toEqual([]); expect(c.blocks.length).toBeLessThan(16000); } });
});
