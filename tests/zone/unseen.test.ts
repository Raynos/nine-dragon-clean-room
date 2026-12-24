// What the city's lists of unseen walls take the body of (src/zone/city/unseen, written by bounds.test.ts with WHOLE=1 BAKE=1) must not be a house that one sees: he would walk or fly into its wall.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import { housesOf, inHouse, withHouses } from '../../tools/zone/baked-houses';

const DIR = `src/zone/city/unseen/${now.city}`, houses = withHouses().flatMap(housesOf);
/** its place, and why it has no body although a house is drawn there */
const MEANT: readonly (readonly [x: number, y: number, z: number, why: string])[] = [[76.17, 239.91, -107.24, 'the door of the gym in Hum Street stands in it']];

test('the baked houses are read', () => { expect(withHouses().length).toBeGreaterThan(10); expect(houses.length).toBeGreaterThan(2000); expect(houses.filter((b) => Math.abs(b.x) > 260 || b.y < -10 || b.y > 510 || Math.abs(b.z) > 260)).toEqual([]); });
test('no house that is drawn from a baked file has lost its body', () => {
  const bare = readdirSync(DIR).flatMap((f) => (JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as [number, number, number][]).filter(([x, y, z]) => inHouse(houses, x, y, z) && !MEANT.some((m) => Math.hypot(m[0] - x, m[1] - y, m[2] - z) < .05)).map((p) => `${f.replace('.json', '')}: ${p.join(', ')}`));
  expect(bare).toEqual([]);
});
