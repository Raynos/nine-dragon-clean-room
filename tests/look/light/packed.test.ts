// The city's solids as boxes, along the list before (src/look/light/boxes.ts), and a district's solids that stay the same ones (src/zone/city/placed.ts)
import { expect, it } from 'vitest';
import { upright, type Turned } from '../../../src/look/light/boxes';
import { placed } from '../../../src/zone/city/placed';

const some = (n: number, from: number): Turned[] => Array.from({ length: n }, (_, i) => ({ x: from + i, y: i % 7, z: i % 13, hx: 1, hy: 2, hz: 1 + (i % 3), yaw: i % 4 ? 0 : 0.4 }));
/** each by itself, so nothing is known of the others */
const alone = (all: readonly Turned[]): number[] => all.flatMap((q) => [...upright([{ ...q }])]);

it('gives the same boxes whatever stood in the list before', () => {
  const city = some(900, 0), street = some(200, 5000), other = some(150, 9000);
  const lists = [city, [...city, ...street], [...city.filter((_, i) => i < 300 || i > 420), ...street, ...other], [...city, ...other], [], [...street].reverse(), [...city, ...street], [city[5]!, city[5]!, city[4]!]];
  const want = lists.map(alone); for (const [i, l] of lists.entries()) expect([...upright(l)]).toEqual(want[i]);
});
it('gives a solid that has not moved as the same one, and one that has as another', () => {
  const q = { x: 1, y: 2, z: 3, hx: 1, hy: 1, hz: 1 }, at = { x: 10, y: 0, z: 0 }, a = placed(q, at); expect(a).toEqual({ ...q, x: 11 }); expect(placed(q, at)).toBe(a);
  q.y = 5; const b = placed(q, at); expect(b).not.toBe(a); expect(b.y).toBe(5); expect(a.y).toBe(2); expect(placed(q, { x: 0, y: 0, z: 0 }).x).toBe(1);
});
