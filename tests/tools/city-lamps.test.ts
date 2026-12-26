// The city's own signs and stalls in its baked light (tools/city-lamps.ts): what burns on the page burns there too, each sign in its own colour.
import { expect, it } from 'vitest';
import type { Packed } from '../../src/page/city-file';
import { lightOf } from '../../tools/city-light';
import { cityLamps } from '../../tools/city-lamps';

// (the smallest city: one floor on its rock)
const piece = (id: string, g: string, y: number) => ({ id, g, kind: 'slab', own: 'under', dist: 7, shape: 'box', c: [0, y, 0], size: [20, 0.4, 20], yaw: 0, on: ['rock'], mat: 'steel', look: { surface: 0, colour: [1, 1, 1], glow: 0, seed: 3 } });
const foot = Array.from({ length: 141 }, (_, i) => [-18, i - 70]);
const ROCK = { floor: 40, lean: 0.09, banks: [{ name: 'W', foot, tops: [52], lips: foot.map(() => [2]) }], river: { line: [[20, -80], [14, 0]], half: 5, bed: 35, north: 1.3 }, gorge: { line: [[14, 0], [14, 80]], half: 6, bed: 25, south: 0.7, stair: { wide: 3, long: 26, from: 2, to: 24 } }, shaft: { x: 10, z: 3, r: 9, bed: 12 } };
const PALETTE = [0xff2211, 0x22ff66, 0x2266ff];
// (sixty upright boards, 8 m apart, in three colours by turns)
const rows = Array.from({ length: 60 }, (_, i) => [i * 8 - 236, 60, 0, 0.7, 2.6, 0.12, 0, i % 3, 4, 1]);
const file = { city: { city: 'a', pieces: [piece('0', '0', 120)], land: { step: 1, n: 3, heights: [1, 2, 3], rock: ROCK, rooms: [], water: [] }, counts: { pieces: 1 } }, drawn: { city: 'a', counts: { rows: rows.length, bars: 0 }, rows, bars: [], tints: true }, palette: PALETTE } as unknown as Packed & { palette: number[] };
/** the city's own signs, without the rings' below The Well: those stand by a rule of their own */
const own = () => cityLamps(file).signs.filter((l) => l.at[2] === 0 && l.at[1] === 60);

it('gives every sign that burns one lamp where it hangs, strongest in its own colour, and leaves the dead ones dark', () => {
  const lamps = own(); expect(lamps.length).toBeGreaterThan(20); expect(lamps.length).toBeLessThan(60);
  const strongest = (c: readonly number[]): number => c.indexOf(Math.max(...c)), neon = lamps.filter((l) => strongest(l.colour) === (l.at[0] + 236) / 8 % 3);
  expect(neon.length).toBeGreaterThan(lamps.length / 3); for (const l of lamps) expect(Math.max(...l.colour)).toBeCloseTo(1, 5);
});

it('leaves the city that the page draws as it was', () => { const was = JSON.stringify(file); cityLamps(file); expect(JSON.stringify(file)).toBe(was); });

it('throws a lamp of its own colour on what stands beside it', () => {
  const block = { cell: 4, nx: 16, ny: 16, nz: 16 }, none = { ...file.drawn, counts: { rows: 0, bars: 0 }, rows: [] } as never, light = lightOf(file.city, none, block, [{ at: [2, 30, 2], colour: [0.1, 1, 0.2], power: 20, reach: 12 }]);
  const cells = Buffer.from(light.cells, 'base64'), n = 4096, [i, j, k] = [6, 30, 2].map((v, a) => Math.floor((v - light.low[a]!) / light.cell)) as [number, number, number], at = (k * 16 + j) * 16 + i;
  expect(light.lamps).toBe(1); expect(cells[n + at]).toBeGreaterThan(20); expect(cells[n + at]).toBeGreaterThan(cells[at]! * 1.5);
});
