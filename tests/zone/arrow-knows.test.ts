// To where the late missions wait for him the arrow knows the whole way on foot. (24 December 2026: The Cut began on a roof under a balustrade that holds him, and Both Hands behind a board wall whose gap the
// felt floors don't know: the arrow pointed through the air, or down into the gorge.) In the page itself: tools/walks/arrow-knows.mjs.
import { expect, it } from 'vitest';
import { BOARDS, GAP } from '../../src/districts/last-stair/plan';
import { LAST, LAST_MARKS } from '../../src/one/m20/where';
import { GAP_AT, leads } from '../../src/one/stories/city/both-hands';
import { BALUSTRADE } from '../../src/one/stories/city/the-cut';
import { CLIMBS } from '../../src/zone/open/road';
import { all, follows, gap, spot } from './follows';

it.each([['The Cut, from the stair up the cliff', { x: 171.9, y: 392.3, z: -107.7 }, BALUSTRADE], ['The Cut, from the travel stop', spot('kite-roofs', 'stop'), BALUSTRADE],
  ['Both Hands, from the stop under it', spot('last-stair', 'shelf'), GAP_AT], ['Both Hands, from Engine Row', spot('engine-row', 'stop'), GAP_AT], ['Both Hands, from the Hanging Village', spot('hanging-village', 'stop'), GAP_AT]] as const)('%s', async (_, from, goal) => {
  const r = await follows(all.nearest(from, 3)!, goal); expect(r.left, JSON.stringify(r)).toBeLessThan(3.1); expect(r.steps).toBeLessThan(1500);
}, 60_000);
// (24 December 2026: under the roof homes he ran about for two minutes, with the arrow on the table 31 m over him)
it.each([['the red door', 'door'], ['the travel stop', 'stop']])('to the table on the roof beside the theatre it leads by the stair\'s door, from %s', async (_, from) => {
  const table = { x: 158.4, y: 223.1, z: 16.2 }, door = spot('red-door', 'roof-door'), r = await follows(all.nearest(spot('red-door', from), 3)!, table, door); expect(gap(r.at, door), JSON.stringify(r)).toBeLessThan(3.1); expect(gap(table, spot('red-door', 'roof'))).toBeLessThan(45);
}, 60_000);
it('and every stair of that kind is known to it', () => {
  const ways = Object.entries(import.meta.glob<string>('../../src/districts/*/zone.ts', { query: '?raw', import: 'default', eager: true })).flatMap(([, s]) => [...s.matchAll(/spot: '([a-z-]+)\/([a-z-]+)', within: true/g)].map((m) => [m[1]!, m[2]!] as const)); expect(ways.length).toBeGreaterThan(0);
  for (const [of, out] of ways) expect(CLIMBS.some(([id, door, up]) => id === of && (out === up || out === door)), `${of}/${out}`).toBe(true);
});
it('and at the gap in the board wall he is shown the street behind it', () => {
  expect(GAP_AT.x).toBeCloseTo((GAP.x0 + GAP.x1) / 2, 1); expect(GAP_AT.z - BOARDS.z).toBeGreaterThan(.8); expect(GAP_AT.z - BOARDS.z).toBeLessThan(1.5);
  const { x, y, z } = LAST_MARKS.start!.at, at = LAST.to(x, y, z); expect(leads(at, spot('last-stair', 'shelf'))).toBe(GAP_AT); expect(leads(at, GAP_AT)).toBe(at); expect(leads(at, { ...at, z: at.z + 1 })).toBe(at);
});
