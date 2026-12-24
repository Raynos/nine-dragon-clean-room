// The city's solids near a district, by blocks instead of asking every one (src/zone/city/blocks.ts)
import { expect, it } from 'vitest';
import { Blocks } from '../../src/zone/city/blocks';
import { away } from '../../src/zone/city/district';

it('finds the same solids as asking every one, in the same order', () => {
  let s = 5; const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647, all = Array.from({ length: 6000 }, () => ({ x: r() * 500 - 250, y: r() * 500, z: r() * 500 - 250, hx: 1, hy: 1, hz: 1 })), blocks = new Blocks(all);
  for (const box of [{ min: { x: -50, y: 176, z: -48 }, max: { x: 54, y: 228, z: 95 } }, { min: { x: 205, y: 410, z: -146 }, max: { x: 248, y: 432, z: -26 } }, { min: { x: -250, y: 0, z: -250 }, max: { x: -249, y: 1, z: -249 } }]) { const want = all.filter((b) => away(b, box) < 60); expect(want.length).toBeGreaterThan(5); expect(blocks.near(box, 60)).toEqual(want); }
});
