// First Station: what the supper hall costs, and that nobody is put into something solid at a named place.
import { expect, test } from 'vitest';
import { Set4 } from '../../src/one/m4/build';
import { card } from '../../src/districts/first-station/card';
import { WHITE, parts, whiteness } from '../../src/districts/first-station/hall';
import { load } from '../../src/districts/first-station/look';
import { FLOOR, HALF, PIERS, ROWS, TABLE } from '../../src/districts/first-station/where';

const looks = await load({ phone: false }), solids = looks.ground!.solids!;
const inPier = (x: number, z: number): boolean => ROWS.some((a) => PIERS.some((b) => Math.abs(x - a) < HALF + .35 && Math.abs(z - b) < HALF + .35));
test('it costs no more than it may', () => { const n = Object.values(looks.look!.shapes!).reduce((sum, s) => sum + s.triangles, 0); console.log('triangles', n, 'lamps', looks.lamps!.length); expect(n).toBeLessThan(600_000); expect(looks.lamps!.length).toBeLessThan(200); });
test('every named place is free', () => { for (const [name, { at }] of Object.entries(card.spots)) { expect(inPier(at.x, at.z), name).toBe(false); expect(solids.filter((b) => Math.abs(at.x - b.x) < b.hx + .35 && Math.abs(at.z - b.z) < b.hz + .35 && Math.abs(at.y + .95 - b.y) < b.hy + .85).length, name).toBe(0); } });
test('between the two rows of tables two people can pass', () => { const [a, b] = TABLE.rows, edge = TABLE.bench + .16; expect(b - a - 2 * edge).toBeGreaterThan(1.8); });
test('without the city the hall carries him: floor, steps, piers and walls are solid', () => {
  const all = parts(true).flatMap((f) => { const s = new Set4(); f(s); return s.solids; }), under = (x: number, y: number, z: number): boolean => all.some((b) => Math.abs(x - b.x) <= b.hx && Math.abs(z - b.z) <= b.hz && Math.abs(b.y + b.hy - y) < 0.2);
  for (const [name, { at }] of Object.entries(card.spots)) expect(under(at.x, at.y, at.z), name).toBe(true); expect(under(-75, 12.9, 11), 'the front door').toBe(true);
  expect(all.some((b) => Math.abs(-73.4 - b.x) < b.hx && Math.abs(-25 - b.z) < b.hz && Math.abs(FLOOR + 3 - b.y) < b.hy), 'a pier').toBe(true);
});
test('the white light runs from the doors to the front steps, all dark at 0 and all bright at 1', () => { for (const l of WHITE) { expect(whiteness(0, l)).toBe(0); expect(whiteness(1, l)).toBe(1); } expect(whiteness(0.5, WHITE[0]!)).toBe(1); expect(whiteness(0.5, WHITE[WHITE.length - 1]!)).toBe(0); });
