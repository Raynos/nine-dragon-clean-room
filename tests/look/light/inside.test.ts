// A lamp in a room that no daylight reaches burns by day too, if whoever built the room says so (Source.inside).
import { describe, expect, it } from 'vitest';
import { hourAt } from '../../../src/look/light/hours';
import { burnsAt, type Source } from '../../../src/look/light/light';

const lamp: Source = { at: [0, 3, 0], colour: [1, 1, 1], power: 10, reach: 7 }, two: readonly Source[] = [lamp, { ...lamp, inside: true }], open = [0.35, 0.35];
describe('a lamp in a deep room', () => {
  it('burns at noon, where the one without the word is out', () => { const [out, on] = burnsAt(two, open, hourAt(12).day); expect(out).toBeLessThan(0.05); expect(on).toBe(1); });
  it('burns in the evening like any other', () => { const [a, b] = burnsAt(two, open, hourAt(19.5).day); expect(a).toBeGreaterThan(0.95); expect(b).toBe(1); });
  it('never changes with the hour, so that it asks for no new grids', () => { const all = [0, 6, 9, 12, 16, 18, 19.5, 23].map((c) => burnsAt(two, open, hourAt(c).day)[1]); expect(new Set(all)).toEqual(new Set([1])); });
});
