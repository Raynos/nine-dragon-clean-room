// The posts of the travel stops: on a floor he can walk to, and not before what the district shows first.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { CARDS, settle } from '../../src/zone/city/district';
import { SHEETS } from '../../src/mmo/hud/city-map';
import { BEHIND, besideOf, postAt } from '../../src/zone/city/stop-post';

// (those that open only after a mission as well: a gang of Riverside slept through all of this, for only what is open from the start was looked at)
settle(() => true);
const { city } = JSON.parse(readFileSync('pages/city/now.json', 'utf8')) as { city: string };
const ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${city}.ways`))).buffer), nav = new TileNav();
for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
const stops = CARDS.filter((c) => c.open).flatMap((c) => Object.keys(c.stops ?? {}).flatMap((n) => (c.spots[n] ? [{ id: `${c.id}/${n}`, mark: c.spots[n], beside: besideOf(SHEETS[c.partOf ?? c.id]?.post, n) }] : [])));

/** Known, and being mended. This list only gets shorter: whoever mends one takes it out, and as long as it stands here although it is right, its test is red */
const KNOWN: readonly string[] = ['hanging-village/stop'];
test('there are stops', () => { expect(stops.length).toBeGreaterThan(4); });
for (const { id, mark, beside } of stops) (KNOWN.includes(id) ? test.fails : test)(`${id}: its post stands on a floor, and he gets to it`, () => {
  const [x, y, z] = postAt(mark, beside), under = nav.nearest(mark.at, 1.5)!, there = nav.nearest({ x, y, z }, 1);
  expect(there && Math.hypot(there.x - x, there.z - z)).toBeLessThan(0.3); expect(Math.abs(there!.y - under.y)).toBeLessThan(0.15); expect(nav.path(mark.at, there!, 40_000)).toBeTruthy();
});
test('it is out of the picture, or at its edge', () => {
  // (the lens: 4.2 m behind him and 0.26 to his right, as measured in a picture)
  const off = ([side, back]: readonly [number, number]): number => (Math.atan2(Math.abs(side - 0.26), 4.2 - back) * 180) / Math.PI;
  expect(off(BEHIND)).toBeGreaterThan(60); for (const { id, beside } of stops) expect(off(beside), id).toBeGreaterThan(25);
  // to his right is the right: he looks along +z, and x grows to his left
  expect(postAt({ at: { x: 0, y: 0, z: 0 }, facing: 0 }, [1, 2]).map(Math.round)).toEqual([-1, 0, -2]);
});
