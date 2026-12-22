import { readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import { findHooks, type Block } from '../../src/zone/city/hooks-bake';
import { allHooks, rowOf } from '../../src/zone/hooks';

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Block => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
const ground = box(-60, 60, -1, 0, -60, 60), house = box(-20, 20, 0, 9, -8, 8), all = [{ min: { x: -60, y: -1, z: -60 }, max: { x: 60, y: 40, z: 60 } }];
test('a house in the open gets irons all round, each over the edge, with the roof behind it, and none on the ground', () => {
  const found = findHooks([ground, house], all); expect(found.length).toBeGreaterThan(5); expect(found.every((h) => h.floor === 9)).toBe(true);
  const { land, x, z } = allHooks(found.map(rowOf), [])[0]!; expect(Math.abs(land.x) < 20 && Math.abs(land.z) < 8).toBe(true); expect(Math.abs(x) > 20 || Math.abs(z) > 8).toBe(true);
  for (const [i, a] of found.entries()) for (const b of found.slice(i + 1)) expect(Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2])).toBeGreaterThan(8.9);
});
test('no iron where nobody can throw a line, land, or go', () => {
  expect(findHooks([house], all), 'nowhere to stand').toEqual([]); expect(findHooks([ground, box(-20, 20, 0, 2, -8, 8)], all), 'he jumps that').toEqual([]); expect(findHooks([ground, box(-20, 20, 0, 24, -8, 8)], all), 'too high').toEqual([]);
  expect(findHooks([ground, house, box(-21, 21, 9.5, 12, -9, 9)], all).filter((h) => h.floor === 9), 'something stands on the roof').toEqual([]);
  expect(findHooks([ground, house], [{ min: { x: -60, y: -1, z: -60 }, max: { x: 60, y: 5, z: 60 } }]), 'the roof is out of bounds').toEqual([]);
});
test('a district adds its own and takes the rule\'s away', () => {
  const rows = findHooks([ground, house], all).map(rowOf), one = { id: 'mine', at: rows[0]!.slice(0, 3) as never as [number, number, number], turn: 0, floor: 9 };
  const ids = allHooks(rows, [['a', { hooks: [one] }]]).map((a) => a.id); expect(ids.filter((i) => i === 'a/mine')).toHaveLength(1); expect(ids).toHaveLength(rows.length);
  expect(allHooks(rows, [['a', { without: all }]])).toEqual([]);
});
test('the city that is out has them', () => { expect(readdirSync(new URL('../../src/zone/city/hooks', import.meta.url))).toContain(`${now.city}.json`); });
