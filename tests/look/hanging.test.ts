import { describe, expect, it } from 'vitest';
import { Shape } from '../../src/look/parts/shape';
import { aerial, airBox, cage, greens, homeBalcony, leanTo, line, tank, washing, type Hang } from '../../src/look/doors/hanging';
import { fewer } from '../../src/look/doors/fewer';
import { inside } from './inside';

const PARTS: Record<string, (s: Shape, o: Hang) => void> = {
  cage: (s, o) => cage(s, { ...o, wide: 1.5, tall: 1.4 }), 'lean-to': (s, o) => leanTo(s, { ...o, wide: 2.4 }), washing: (s, o) => washing(s, { ...o, wide: 2.6 }), greens: (s, o) => greens(s, { ...o, wide: 1.6 }), balcony: (s, o) => homeBalcony(s, { ...o, wide: 2.8 }),
  'air box': airBox, tank, aerial, 'line over the street': (s, o) => line(s, [-6, 9, 0], [6, 9.6, 1], o),
};
const drawn = (f: (s: Shape, o: Hang) => void, seed: number, far: boolean): Shape => { const s = new Shape(); f(s, { seed, far }); return s; };

describe('what hangs on the walls', () => {
  for (const [name, f] of Object.entries(PARTS)) it(`${name}: under 1,500 triangles near and 150 far, faces out, and no two alike`, () => {
    const shapes = new Set<string>();
    for (let seed = 1; seed <= 24; seed++) {
      const near = drawn(f, seed, false), far = drawn(f, seed, true);
      expect(near.triangles, `near, seed ${seed}`).toBeLessThan(1500); expect(far.triangles, `far, seed ${seed}`).toBeLessThan(150); expect(far.triangles).toBeGreaterThan(8);
      expect(inside(near), `turned, seed ${seed}`).toBeLessThan(.02); expect(inside(far), `turned far, seed ${seed}`).toBeLessThan(.02);
      // the far one stands where the near one does
      const a = near.build().boundingBox!, b = far.build().boundingBox!; for (const k of ['x', 'y', 'z'] as const) { expect(Math.abs(a.min[k] - b.min[k]), `${k} low, seed ${seed}`).toBeLessThan(.95); expect(Math.abs(a.max[k] - b.max[k]), `${k} high, seed ${seed}`).toBeLessThan(.95); }
      const at = near.build().getAttribute('position'), mean = [0, 0, 0]; for (let i = 0; i < at.count; i++) { mean[0]! += at.getX(i) / at.count; mean[1]! += at.getY(i) / at.count; mean[2]! += at.getZ(i) / at.count; }
      // to two centimetres: a line's ends are given, so where its weight hangs counts too
      shapes.add([...a.min.toArray(), ...a.max.toArray(), ...mean].map((q) => (q * 50).toFixed(0)).join() + near.triangles);
    }
    expect(shapes.size).toBe(24);
  });
});

// 4,400 plants and 1,500 cages hang in the city: what one of them costs, all of them cost
it('a phone gets fewer leaves and plain boxes in the same places, and what is far off looks the same on both', () => {
  const sum = (seeds: number, far: boolean): number => { let n = 0; for (let seed = 1; seed <= seeds; seed++) for (const name of ['cage', 'greens', 'balcony']) n += drawn(PARTS[name]!, seed, far).triangles; return n / seeds; };
  const near = sum(60, false), far = sum(60, true); fewer.phone = true; try { expect(sum(60, false)).toBeLessThan(near * .92); expect(sum(60, true)).toBe(far); } finally { fewer.phone = false; }
});
