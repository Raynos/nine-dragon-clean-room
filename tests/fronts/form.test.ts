// The form of a front, and the city's own houses in it.
import { describe, expect, test } from 'vitest';
import { faults, inCity, jointOf, type Front } from '../../src/fronts/form';
import { cellOf } from '../../src/core/space';
import { CityFronts, frontsOf as plain, hash, houseOf, packFronts, thrown } from '../../src/fronts/plain';
import type { Box } from '../../src/fronts/around';

const frontsOf = (b: Box) => plain(houseOf(b));

const house = { x: 10, y: 30, z: -20, hx: 7.25, hy: 9, hz: 4.35, paint: { as: 64, tint: 3, pitch: 2.9 } };
describe('a house of the city as fronts', () => {
  test('has four sides, without a fault, and as many windows as the mesh counts', () => { const all = frontsOf(house); expect(all.map((f) => Math.round(f.wide / 2.9))).toEqual([3, 3, 5, 5]); expect(all.flatMap(faults)).toEqual([]); for (const f of all) expect(f.bays).toHaveLength(Math.round(f.wide / 2.9) * 6); });
  test('its bays lie on its walls, and look out of it', () => { for (const f of frontsOf(house)) for (const b of f.bays) { const [x, y, z] = inCity(f, [b.x + b.wide / 2, b.y + b.high / 2, 0]), [u, , w] = inCity(f, [b.x + b.wide / 2, b.y, 1]), dx = Math.abs(x - 10) - 7.25, dz = Math.abs(z + 20) - 4.35; expect(Math.max(dx, dz)).toBeCloseTo(0, 4); expect(Math.max(Math.abs(u - 10) - 7.25, Math.abs(w + 20) - 4.35)).toBeCloseTo(1, 4); expect(y).toBeGreaterThan(21); } });
  test('turned, it is the same house', () => { const a = Math.PI / 6, t = frontsOf({ ...house, rot: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }); expect(t.flatMap(faults)).toEqual([]); expect(t.map((f) => f.bays.map((b) => b.fill))).toEqual(frontsOf(house).map((f) => f.bays.map((b) => b.fill))); });
  test('the dice are the shader\'s: whole numbers in, the same for ever', () => { expect(hash(0)).not.toBe(hash(1)); expect(thrown(3, 4, 17, 100)).toEqual(thrown(3, 4, 17, 100)); });
});
test('a front says what is wrong with it', () => {
  const bay = { col: 0, row: 1, x: 0, y: 3, wide: 3, high: 3, seed: 1, fill: { is: 'shop', trade: 'tea', enter: true } as const, hung: [] }, f: Front = { id: 'f', at: [0, 0, 0], turn: 0, wide: 5, high: 6, deep: 4, seed: 1, street: true, free: 2, reach: 1, bays: [bay, { ...bay, col: 1, x: 2.5, fill: { is: 'wall' } }] };
  expect(faults(f)).toHaveLength(4); expect(jointOf({ ...bay, hole: { x: .5, y: 0, wide: 2, high: 2.7 } })).toEqual([1.5, 3, 0]);
});
describe('a house in its surroundings', () => {
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, as = 16): Box => ({ x, y, z, hx, hy, hz, paint: { as, tint: 1, ...(as >= 64 && { pitch: 2.9 }) } });
  // a street 20 m up along its front (+z), a neighbour against its left side, and nothing at its back
  const street = [box(0, 30, 0, 14.5, 15, 6, 64), box(0, 19.75, 10, 20, .25, 4, 18), box(-20, 30, 0, 5.5, 16, 7)], file = packFronts(street), all = new CityFronts(file).in(cellOf(0, 30, 0));
  const side = (name: string) => all.find((f) => f.id.endsWith(name));
  test('has shops, shutters and doors where the floor runs, and only there', () => { const on = all.flatMap((f) => f.bays.filter((b) => b.walk).map((b) => ({ f, b }))); expect(on.length).toBeGreaterThan(0); for (const { f, b } of on) { expect(f.id.endsWith('z+')).toBe(true); expect(f.at[1] + b.y).toBeCloseTo(20, 3); } });
  test('leaves out the side a neighbour hides, and is without a fault', () => { expect(side('x-')).toBeUndefined(); expect(side('x+')).toBeDefined(); expect(all.flatMap(faults)).toEqual([]); });
  test('comes out the same each time the file is read', () => { expect(new CityFronts(packFronts(street)).in(cellOf(0, 30, 0))).toEqual(all); expect(() => new CityFronts(file.slice(0, -1))).toThrow(/cut off/); });
});
