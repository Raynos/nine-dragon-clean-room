// The haze over the city takes the colour of the streets round a place (pages/city/day.ts, `blocks`).
import { expect, it } from 'vitest';
import { blocks, outsideOf } from '../../../pages/city/day';
import { HOURS } from '../../../pages/city/hours';

it('gives each block the mean light and the mean sky of its cells, light taken as light', () => {
  const fine = new Uint8Array(8 * 4 * 4 * 4); for (let i = 0; i < fine.length; i += 4) { const right = (i / 4) % 8 >= 4; fine[i] = right ? 200 : 0; fine[i + 3] = right ? 0 : 255; }
  const { data, n } = blocks(fine, [8, 4, 4], 4); expect(n).toEqual([2, 1, 1]); expect([...data]).toEqual([0, 0, 0, 255, 200, 0, 0, 0]);
  // half of a block at 200 is half the light: 200 times the root of a half
  const half = new Uint8Array(4 * 4 * 4 * 4); for (let i = 0; i < half.length; i += 4) half[i] = (i / 4) % 4 >= 2 ? 200 : 0; expect(blocks(half, [4, 4, 4], 4).data[0]).toBeCloseTo(141, -0.5);
});

it('leaves a city without its light under the open sky', () => { expect([...blocks(new Uint8Array([0, 0, 0, 255]), [1, 1, 1], 4).data]).toEqual([0, 0, 0, 255]); });

it('thins the haze with height and keeps every share between 0 and 1', () => { for (const h of Object.values(HOURS)) { expect(h.haze[1]).toBeGreaterThan(h.haze[0]); for (const v of h.rows) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } } });

it('keeps nothing back in the haze for a lens in the city, and all of its share from 60 m outside on', () => {
  const city = { low: [-256, 0, -256] as [number, number, number], n: [128, 128, 128] as [number, number, number], cell: 4 }, at = (x: number, y: number, z: number): number => outsideOf([x, y, z], city);
  for (const [x, y, z] of [[-19, 132, 32], [-12, 251, 123], [255, 511, -255], [256, 250, 0]] as const) expect(at(x, y, z)).toBe(0);
  expect(at(286, 250, 0)).toBeCloseTo(0.5); expect(at(316, 250, 0)).toBe(1); expect(at(-560, 350, 600)).toBe(1); let was = 0; for (let x = 256; x < 330; x += 4) { const now = at(x, 250, 0); expect(now).toBeGreaterThanOrEqual(was); was = now; }
});

it('is never brighter before the city\'s own walls than before what lies outside, or towers towards the sunset are one pink sheet', () => { for (const h of Object.values(HOURS)) { expect(h.walls[0]).toBeLessThanOrEqual(0.45); expect(h.walls[1]).toBeLessThanOrEqual(1); } expect(HOURS.evening.walls[0]).toBeLessThan(0.2); expect(HOURS.evening.walls[1]).toBeLessThan(0.6); });
