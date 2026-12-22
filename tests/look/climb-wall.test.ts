// The dressed wall of mission 2 keeps to its rules: the holds are the rules' own, and nothing hangs where he climbs, leaps or flies.
import { describe, expect, it } from 'vitest';
import { rooms } from '../../src/kit/rooms/climb';
import { BALCONIES, FACES, HOLDS, climbWall, mayHang } from '../../src/look/kit/climb-wall';
import type { Shape } from '../../src/look/parts/shape';

const w = climbWall(), { geo, catches } = rooms[0]!.built();
/** the middles of all triangles that lie in a box */
function inside(g: { triangles: number; build(): ReturnType<Shape['build']> }, lo: readonly number[], hi: readonly number[]): string[] {
  if (!g.triangles) return []; const q = g.build(), at = q.attributes.position!, idx = q.index!, out: string[] = [];
  for (let t = 0; t < idx.count; t += 3) { const m = [0, 1, 2].map((k) => [0, 1, 2].reduce((n, c) => n + at.getComponent(idx.getX(t + c), k) / 3, 0)); if (m.every((v, k) => v > lo[k]! && v < hi[k]!)) out.push(m.map((v) => v.toFixed(2)).join(' ')); }
  return out;
}
const all = [w.block.walls, w.block.leaves, w.block.washing, w.block.awnings, w.block.goods], hits = (lo: readonly number[], hi: readonly number[]): string[] => all.flatMap((g) => inside(g, lo, hi));

describe('the wall of the climb', () => {
  it('has the holds and balconies of the rules', () => {
    expect(HOLDS.map(({ id, x, z, half, y0, y1 }) => ({ id, x, z, half, y0, y1 }))).toEqual(catches!.holds!.map(({ id, x, z, half, y0, y1 }) => ({ id, x, z, half, y0, y1 })));
    for (const [x, y] of BALCONIES) expect(geo.solids.some((b) => Math.abs(b.x - x) < .01 && Math.abs(b.y - b.hy - y) < .01 && Math.abs(b.hx - 1.8) < .01)).toBe(true);
    for (const f of FACES) expect(geo.solids.some((b) => Math.abs(b.z + b.hz - f.z) < .01 && Math.abs(b.y + b.hy - f.y1) < .01)).toBe(true);
  });
  /** the rules' own balcony beside hold c is there anyway: it may stand up to its rail and the pots on it */
  const own = (p: string): boolean => { const [x, y] = p.split(' ').map(Number); return x! > 8.12 && y! > 13.5 && y! < 15.75; };
  it('leaves 1.6 m before every hold free, and .6 m to its sides', () => { for (const h of HOLDS) expect(hits([h.x - h.half - .55, h.y0 + .1, h.z + .19], [h.x + h.half + .55, h.y1 - .1, h.z + 1.6]).filter((p) => !own(p)), `hold ${h.id}`).toEqual([]); });
  it('leaves the leaps and the way of the hook free', () => { expect(hits([-1.6, 6.4, .19], [2.8, 8.4, 1.6])).toEqual([]); expect(hits([2.8, 11.5, .19], [5.1, 15, 1.6])).toEqual([]); expect(hits([.8, 25.5, -2.6], [4, 31, -1.2])).toEqual([]); });
  it('leaves the ledges free along the wall', () => { for (const [y, z] of [[20, -3], [31, -6], [40, -9]] as const) expect(hits([-3, y + .1, z + .2], [8.5, y + 2, z + 1.8]), `ledge at ${y}`).toEqual([]); });
  it('lets nothing big hang beside the lens', () => { for (const h of HOLDS) expect(hits([h.x - h.half - 2.4, h.y0 + .5, h.z + .62], [h.x + h.half + 2.4, h.y1 - .5, h.z + 1.6]).filter((p) => !own(p)), `hold ${h.id}`).toEqual([]); });
  it('says no to a balcony beside a hold, and yes to it far off', () => { expect(mayHang(0, 3.2, 5, 3, 5, 1.2)).toBe(false); expect(mayHang(0, -9, -6, 3, 5, 1.2)).toBe(true); expect(mayHang(0, 2, 3, 3, 5, .13)).toBe(true); });
  it('stays inside its budget', () => { expect(w.block.triangles).toBeLessThan(380_000); expect(w.lamps.length).toBeLessThan(32); });
});
