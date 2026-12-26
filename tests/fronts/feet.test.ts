// The concrete under houses: shut shops where a floor runs, pipes where none does, and all of it goes by the name of the house over it.
import { expect, test } from 'vitest';
import type { Box } from '../../src/fronts/around';
import { feetOf } from '../../src/fronts/feet';
import { faults } from '../../src/fronts/form';
import { Maker } from '../../src/fronts/make';
import { CityFronts, keyOf, nameOf, packFronts } from '../../src/fronts/plain';

// twenty houses on concrete feet, a street before them and a drop behind. (their middles lie in the next cell up from those of their feet)
const wall = (b: Box): boolean => b.paint?.as === 16;
const boxes: Box[] = [
  { x: 0, y: 59.75, z: 26, hx: 500, hy: 0.25, hz: 6, paint: { as: 18, tint: 1 } },
  ...Array.from({ length: 20 }, (_, i) => i * 30 - 285).flatMap((x) => [
    { x, y: 62.5, z: 14, hx: 9, hy: 2.5, hz: 6, paint: { as: 16, tint: 1 } },
    { x, y: 71, z: 14, hx: 9, hy: 6, hz: 6, paint: { as: 66, tint: 1, pitch: 2.9 } },
  ]),
];
const feet = feetOf(boxes, wall), city = new CityFronts(packFronts(boxes, () => 0, undefined, feet)), all = city.cells.flatMap((c) => city.in(c).map((f) => ({ c, f }))), low = all.filter((q) => q.f.before);
const without = (): CityFronts => new CityFronts(packFronts(boxes, () => 0));

test('each foot is found with its house, and has its name', () => {
  expect(feet.length).toBe(20); expect(low.length).toBeGreaterThan(20); const names = new Set(feet.map(([, h]) => nameOf(h)));
  for (const { c, f } of low) { expect(names.has(keyOf(f))).toBe(true); expect(faults(f)).toEqual([]); expect(all.some((q) => q.c === c && !q.f.before && keyOf(q.f) === keyOf(f))).toBe(true); }
});
test('shops and doors only where a floor runs, most of them shut, each with a light', () => {
  const bays = low.flatMap(({ f }) => f.bays), walk = bays.filter((b) => b.walk), n = (is: string): number => walk.filter((b) => b.fill.is === is).length;
  expect(walk.length).toBeGreaterThan(60); expect(n('shutter')).toBeGreaterThan(n('window') * 1.8); expect(n('window')).toBeGreaterThan(5); expect(n('door')).toBeGreaterThan(5);
  for (const b of bays) if (!b.walk) { expect(['wall', 'window']).toContain(b.fill.is); expect(b.hung.some((h) => h.is === 'board')).toBe(false); }
  for (const b of walk) if (b.fill.is !== 'door') expect(b.hung.some((h) => h.lit)).toBe(true);
});
test('without feet the file is what it was', () => { const read = without(); expect(read.cells.flatMap((c) => read.in(c))).toEqual(all.filter((q) => !q.f.before).map((q) => q.f)); });
test('it goes with its house, and draws no wall of its own', () => {
  const m = new Maker(city), { c, f } = low[0]!, tri = (of: Maker, names: string[]): number => { of.stands(c, names.map((k) => [k, 1, 0x808080] as const)); return of.flat(c, [0, 0, 0]).attrs.index.length / 3; };
  expect(tri(m, [])).toBe(0); expect(tri(m, [keyOf(f)])).toBeGreaterThan(tri(new Maker(without()), [keyOf(f)]));
  const put = m.flat(c, [0, 0, 0]).attrs.attrs.find((a) => a.name === 'aPut')!.array, pos = m.flat(c, [0, 0, 0]).attrs.attrs[0]!.array; for (let i = 0; i < put.length; i += 4) if (put[i] === 0) expect(pos[(i / 4) * 3 + 1]!).toBeGreaterThanOrEqual(65 - 1e-3);
});
