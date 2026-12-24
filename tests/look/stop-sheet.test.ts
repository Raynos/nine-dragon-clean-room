import { expect, it } from 'vitest';
import { sheetOf } from '../../src/look/things/stop';

it('the picture of all travel stops stays small enough for every graphics chip, and no two boards share a place', () => {
  for (const n of [1, 18, 19, 41, 60]) {
    const { wide, high, at } = sheetOf(n), places = Array.from({ length: n }, (_, i) => at(i));
    expect(Math.max(wide, high), `${n} stops`).toBeLessThanOrEqual(4096); expect(new Set(places.map(String)).size).toBe(n);
    for (const [x, y] of places) { expect(x + 512).toBeLessThanOrEqual(wide); expect(y).toBeGreaterThanOrEqual(256); expect(y + 208).toBeLessThanOrEqual(high); }
  }
});
