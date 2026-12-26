import { describe, expect, it } from 'vitest';
import { Shape } from '../../src/look/parts/shape';
import { doorPlan, doorway, type DoorPlan } from '../../src/look/doors/doors';
import { LEAST, Rough } from '../../src/look/things/make';
import { inside } from './inside';

const seeds = Array.from({ length: 64 }, (_, i) => i + 1);
/** in how many of its ten marks two doors agree */
const same = (a: DoorPlan, b: DoorPlan): number => (['frame', 'leaf', 'lamp', 'hood', 'step', 'mend', 'odd', a.open ? 'veil' : 'bar'] as const).filter((k) => a[k] === b[k]).length + Number(a.paint === b.paint) + Number(a.under === b.under);
/** What crosses the way in at the height of a man: the share of a grid over the clear hole that some triangle covers, before the hall. */
function crossed(s: Shape, wide: number): number {
  const g = s.build(), at = g.getAttribute('position'), ix = g.index!, hit = new Set<number>(), N = 14, M = 20, x0 = -wide / 2 + .2, w = wide - .4, y0 = .3, h = 1.1;
  for (let i = 0; i < ix.count; i += 3) {
    const q = [0, 1, 2].map((k) => { const n = ix.getX(i + k); return [at.getX(n), at.getY(n), at.getZ(n)] as const; }); if (q.some((v) => v[2] < -.34 || v[2] > .12)) continue;
    const [a, b, c] = q as [typeof q[0], typeof q[0], typeof q[0]], area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(area) < 1e-7) continue;
    for (let u = 0; u < N; u++) for (let v = 0; v < M; v++) { const x = x0 + w * (u + .5) / N, y = y0 + h * (v + .5) / M, e = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / area, f = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / area; if (e >= 0 && f >= 0 && e + f <= 1) hit.add(u * M + v); }
  }
  return hit.size / (N * M);
}

describe('doorways', () => {
  for (const wide of [1.2, 2.4]) for (const open of [true, false]) it(`${open ? 'open' : 'shut'}, ${wide} m: 64 of them within their cost, facing out`, () => {
    for (const seed of seeds) {
      const near = new Shape(), far = new Rough(LEAST.far), hangs = doorway(near, { seed, open, wide, hall: true }); doorway(far, { seed, open, wide, hall: true });
      expect(near.triangles, `near ${seed}`).toBeLessThan(4000); expect(far.triangles, `far ${seed}`).toBeLessThan(520); expect(inside(near), `turned ${seed}`).toBeLessThan(.03); expect(inside(far), `turned far ${seed}`).toBeLessThan(.03);
      for (const g of hangs) { const s = new Shape(); g.draw(s); expect(s.triangles).toBeLessThan(900); }
    }
  });
  it('leaves an open way free, and lays something across a shut one', () => {
    for (const wide of [1.2, 2.4]) for (const seed of seeds) {
      const o = new Shape(), c = new Shape(); doorway(o, { seed, open: true, wide }); doorway(c, { seed, open: false, wide });
      expect(crossed(o, wide), `open ${seed}`).toBeLessThan(.02); expect(crossed(c, wide), `shut ${seed}`).toBeGreaterThan(.95);
    }
  });
  it('gives light to every open door, and none at all to a shut one', () => {
    for (const seed of seeds) {
      const o = new Shape(), c = new Shape(), hangs = doorway(o, { seed, open: true, hall: true }); doorway(c, { seed, open: false });
      expect(o.lamps.length, `open ${seed}`).toBeGreaterThan(1); expect(c.lamps.length, `shut ${seed}`).toBe(0); expect(doorPlan(seed, true).veil === 'none' ? 1 : hangs.length).toBeGreaterThan(0);
    }
  });
  it('makes no two alike, least of all side by side', () => {
    expect(new Set(seeds.map((n) => JSON.stringify(doorPlan(n, true)))).size).toBe(seeds.length);
    for (const n of seeds) for (const d of [1, 2, 3]) expect(same(doorPlan(n, true), doorPlan(n + d, true)), `${n} and ${n + d}`).toBeLessThan(4);
    expect(same(doorPlan(5, true), doorPlan(5, true))).toBe(10); // the measure does see a copy
  });
  it('leans the umbrella on the wall, not in it and not free of it', () => {
    const of = (odd: DoorPlan['odd']): number[] => { const s = new Shape(); doorway(s, { seed: 5, open: false, wide: 1.2, plan: { odd, mend: 'patch', left: false, lamp: 'bulb' } }); return [...s.build().getAttribute('position').array]; };
    const all = of('umbrella'), bare = new Set<string>(), key = (q: number[]): string => q.map((v) => v.toFixed(4)).join(); const other = of('cat'); for (let i = 0; i < other.length; i += 3) bare.add(key(other.slice(i, i + 3)));
    const own: number[][] = []; for (let i = 0; i < all.length; i += 3) { const q = all.slice(i, i + 3); if (!bare.has(key(q))) own.push(q); }
    const high = own.filter((q) => q[1]! > .6), low = own.filter((q) => q[1]! < .08); expect(high.length).toBeGreaterThan(8); expect(low.length).toBeGreaterThan(2);
    const back = Math.min(...high.map((q) => q[2]!)); expect(back).toBeGreaterThan(-.006); expect(back).toBeLessThan(.012); for (const q of low) expect(q[2]).toBeGreaterThan(.1);
  });
});
