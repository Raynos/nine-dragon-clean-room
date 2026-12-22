import { describe, expect, it } from 'vitest';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { awningCloth, awningPoles, basket, birdCage, bougainvillea, carton, cliffRail, gasBottle, handcart, leafPot, plasticCrate, stack, stall, vines, type Plant, type Set as Of } from '../../src/look/things/market';
import { inside } from './inside';

/** how to draw it, the most triangles near and far, and how much larger or smaller the far one may be */
const PARTS: Record<string, [(s: Shape, o: Of) => void, number, number, number]> = {
  'awning cloth': [(s, o) => awningCloth(s, { ...o, wide: 3, out: 2, torn: null }), 1700, 150, .1], 'awning poles': [(s, o) => awningPoles(s, { ...o, wide: 3, out: 2 }), 1200, 80, .1], stall: [(s, o) => stall(s, { ...o, bar: 2.1 }), 13_000, 900, .5], 'cliff rail': [(s, o) => cliffRail(s, { ...o, long: 7.5 }), 1200, 200, .1], 'gas bottle': [gasBottle, 700, 30, .15], 'plastic crate': [plasticCrate, 500, 20, .05], basket: [basket, 1300, 40, .15], carton: [carton, 90, 12, .25],
  crates: [(s, o) => stack(s, 'crates', o), 6000, 150, .4], baskets: [(s, o) => stack(s, 'baskets', o), 8000, 300, .4], cart: [handcart, 13_000, 1200, .4], 'bird cage': [birdCage, 1900, 340, .1], 'leaf pot': [leafPot, 1500, 80, .35], bougainvillea: [bougainvillea, 13_600, 260, .35], 'bougainvillea before the lens': [(s, o) => bougainvillea(s, { ...o, close: true }), 45_000, 260, .35], vines: [(s, o) => vines(s, { ...o, wide: 2, drop: 1.5, flowers: .3 }), 11_000, 500, .9],
};
const drawn = (f: (s: Shape, o: Of) => void, o: Of): Shape => { const s = new Shape(); f(s, o); return s; };
describe('the market street', () => {
  for (const [name, [f, near, far, off]] of Object.entries(PARTS)) it(`${name}: within its cost, whole, and the far one in the same place`, () => {
    for (let seed = 1; seed <= 16; seed++) { const a = drawn(f, { seed }), b = drawn(f, { seed, far: true }); expect(a.triangles, `near ${seed}`).toBeLessThanOrEqual(near); expect(b.triangles, `far ${seed}`).toBeLessThanOrEqual(far); expect(inside(a)).toBeLessThan(.03); expect(inside(b)).toBeLessThan(.03);
      const A = a.build().boundingBox!, B = b.build().boundingBox!; for (const k of ['x', 'y', 'z'] as const) { expect(Math.abs(A.min[k] - B.min[k]), `${k} low ${seed}`).toBeLessThan(off); expect(Math.abs(A.max[k] - B.max[k]), `${k} high ${seed}`).toBeLessThan(off); } }
  });
  it('gives leaves and stems apart, and together they are the whole plant', () => {
    for (const f of [leafPot, bougainvillea, (s: Shape, o: Plant) => vines(s, { ...o, wide: 2, drop: 1.4, flowers: .4 })]) for (const more of [{}, { close: true }, { far: true }]) for (let seed = 1; seed < 6; seed++) {
      const make = (o: Partial<Plant>): Shape => { const s = new Shape(); f(s, { seed, ...more, ...o }); return s; }, all = make({}), stand = make({ of: 'stand' }), leaves = make({ of: 'leaves' }), one = make({ of: 'leaves', one: true });
      expect(stand.triangles + leaves.triangles).toBe(all.triangles); expect(leaves.triangles).toBeGreaterThan(0); expect(one.triangles).toBeLessThan(leaves.triangles * .56); const a = leaves.build().boundingBox!, b = one.build().boundingBox!; expect(a.min.distanceTo(b.min) + a.max.distanceTo(b.max)).toBeLessThan(.01); // the same leaves in the same places
    } });
  it('stands on the ground', () => { for (const f of [stall, gasBottle, plasticCrate, basket, carton, handcart, leafPot]) expect(Math.abs(drawn(f, { seed: 3 }).build().boundingBox!.min.y)).toBeLessThan(.02); });
  it('lets one corner go: it hangs under its bar, which stays bare, and the rest lies where it lay', () => {
    const of = (torn: 0 | 1 | null): Shape => { const s = new Shape(); awningCloth(s, { seed: 81, wide: 4, out: 2.4, high: 3.45, torn, close: true }); return s; }, points = (s: Shape): V3[] => { const a = s.build().getAttribute('position'); return Array.from({ length: a.count }, (_, i) => [a.getX(i), a.getY(i), a.getZ(i)] as V3); };
    const all = points(of(null)), near = (list: V3[], end: -1 | 1): number => { const here = (p: V3): boolean => p[0] * end > 1.8 && p[2] > 2.2, high = Math.max(...all.filter(here).map((p) => p[1])); return list.filter((p) => here(p) && Math.abs(p[1] - high) < .1).length; };
    expect(near(all, -1)).toBeGreaterThan(20); expect(near(points(of(0)), -1)).toBeLessThan(near(all, -1) * .5); expect(near(points(of(0)), 1)).toBeGreaterThan(near(all, 1) * .9); expect(near(points(of(1)), 1)).toBeLessThan(near(all, 1) * .5); expect(of(0).build().boundingBox!.min.y).toBeGreaterThan(-2.4);
    const s = new Shape(); awningCloth(s, { seed: 81, wide: 4, out: 2.4, high: 3.45 }); expect(s.triangles).toBeLessThan(7000);
  });
  it('hangs the cloth on its poles', () => { for (let seed = 1; seed < 9; seed++) { const o = { seed, wide: 3.4, out: 2.2, high: 2.9 }, c = new Shape(), p = new Shape(); awningCloth(c, o); awningPoles(p, o); expect(p.build().boundingBox!.min.y).toBeCloseTo(-2.9); expect(Math.abs(c.build().boundingBox!.max.z - p.build().boundingBox!.max.z)).toBeLessThan(.12); } });
});
