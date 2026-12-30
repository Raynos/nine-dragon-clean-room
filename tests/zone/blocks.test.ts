// The city's solids near a district, by blocks instead of asking every one (src/zone/city/blocks.ts)
import { expect, it } from 'vitest';
import { Blocks } from '../../src/zone/city/blocks';
import { away } from '../../src/zone/city/district';

it('finds the same solids as asking every one, in the same order', () => {
  let s = 5; const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647, all = Array.from({ length: 6000 }, () => ({ x: r() * 500 - 250, y: r() * 500, z: r() * 500 - 250, hx: 1, hy: 1, hz: 1 })), blocks = new Blocks(all);
  for (const box of [{ min: { x: -50, y: 176, z: -48 }, max: { x: 54, y: 228, z: 95 } }, { min: { x: 205, y: 410, z: -146 }, max: { x: 248, y: 432, z: -26 } }, { min: { x: -250, y: 0, z: -250 }, max: { x: -249, y: 1, z: -249 } }]) { const want = all.filter((b) => away(b, box) < 60); expect(want.length).toBeGreaterThan(5); expect(blocks.near(box, 60)).toEqual(want); }
});

it('filters the lamp occluders by the original turned house, including a cut piece kept in a different block', () => {
  const standing = { x: 39, y: 10, z: 5, hx: 2, hy: 1, hz: .5 };
  const turned = { ...standing, yaw: Math.PI / 2 };
  const first = { ...standing, x: 82, hx: .7 };
  const split = { ...standing, x: -2, was: first };
  const wrong = { ...turned, was: standing };
  const blocks = new Blocks([first, standing, turned, split, wrong]);
  const box = { min: { x: 25, y: 9, z: 1 }, max: { x: 30, y: 11, z: 14 } };
  const covers = [
    { min: { x: 38, y: 8, z: 2 }, max: { x: 40, y: 12, z: 8 } },
    { min: { x: 81, y: 8, z: 3 }, max: { x: 83, y: 12, z: 7 } },
  ];
  expect(blocks.near(box, 60, covers)).toEqual([first, turned, split]);
  expect(blocks.indices(box, 60, covers)).toEqual([0, 2, 3]);
  expect(new Blocks([split, standing, first, turned, split]).indices(box, 60, covers)).toEqual([0, 2, 3, 4]);
  expect(blocks.near(box, 52, covers)).toEqual([turned, split]);
  expect(blocks.near(box, 60, [])).toEqual([]);
});
