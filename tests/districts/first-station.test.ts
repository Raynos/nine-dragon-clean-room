// First Station: what the supper hall costs, and that nobody is put into something solid at a named place.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/first-station/card';
import { load } from '../../src/districts/first-station/look';
import { HALF, PIERS, ROWS, TABLE } from '../../src/districts/first-station/where';

const looks = await load({ phone: false }), solids = looks.ground!.solids!;
const inPier = (x: number, z: number): boolean => ROWS.some((a) => PIERS.some((b) => Math.abs(x - a) < HALF + .35 && Math.abs(z - b) < HALF + .35));
test('it costs no more than it may', () => { const n = Object.values(looks.look!.shapes!).reduce((sum, s) => sum + s.triangles, 0); console.log('triangles', n, 'lamps', looks.lamps!.length); expect(n).toBeLessThan(600_000); expect(looks.lamps!.length).toBeLessThan(200); });
test('every named place is free', () => { for (const [name, { at }] of Object.entries(card.spots)) { expect(inPier(at.x, at.z), name).toBe(false); expect(solids.filter((b) => Math.abs(at.x - b.x) < b.hx + .35 && Math.abs(at.z - b.z) < b.hz + .35 && Math.abs(at.y + .95 - b.y) < b.hy + .85).length, name).toBe(0); } });
test('between the two rows of tables two people can pass', () => { const [a, b] = TABLE.rows, edge = TABLE.bench + .16; expect(b - a - 2 * edge).toBeGreaterThan(1.8); });
