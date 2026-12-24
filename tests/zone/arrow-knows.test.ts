// To where the late missions wait for him the arrow knows the whole way on foot. (24 December 2026: The Cut began on a roof under a balustrade that holds him, and Both Hands behind a board wall whose gap the
// felt floors don't know: the arrow pointed through the air, or down into the gorge.) In the page itself: tools/walks/arrow-knows.mjs.
import { expect, it } from 'vitest';
import { BOARDS, GAP } from '../../src/districts/last-stair/plan';
import { LAST, LAST_MARKS } from '../../src/one/m20/where';
import { GAP_AT, leads, THROUGH } from '../../src/one/stories/city/both-hands';
import { BALUSTRADE } from '../../src/one/stories/city/the-cut';
import { CLIMBS } from '../../src/zone/open/road';
import { CARDS, whose } from '../../src/zone/city/district';
import { Mmo } from '../../src/mmo/state';
import part from '../../src/zone/open/road';
import { Wide, WIDE } from '../../src/ways/wide';
import { all, follows, gap, nav, spot, ways } from './follows';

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
  const { x, y, z } = LAST_MARKS.start!.at, at = LAST.to(x, y, z); expect(leads(at, spot('last-stair', 'shelf'))).toBe(GAP_AT); expect(leads(at, GAP_AT)).toBe(THROUGH); expect(leads(at, THROUGH)).toBe(at); expect(leads(at, { ...at, z: at.z + 1 })).toBe(at); expect(leads(at, { x: -199, y: 400, z: -166.5 })).toBe(GAP_AT);
});
// (mission 15 on foot, 24 December 2026: nine minutes with the arrow at his own feet, and over a minute with it 31 m over his head after a fall)
const GALLERY = { x: -175.6, y: 362.6, z: -154.2 };
/** the arrow for somebody who stands where he is put */
async function shown(at: { x: number; y: number; z: number }) {
  for (const id of nav.loaded) nav.drop(id); const hero = { pos: { ...at }, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: GALLERY }]);
  const round = new Wide(nav, ways, WIDE.reach), run = (await part.begin({ game: { hero }, mmo, fight: { nav }, visit: { quests: { done: () => true } } } as never))!;
  return { hero, for: (s: number) => { for (let i = 0; i < s * 4; i++) { while (!round.tick(hero.pos)); run.tick!(0.25); nav.work(1e6); } return mmo.roads[0]?.at ?? null; } };
}
it('never lies at the feet of somebody who stands there', async () => { const at = { x: -178.85, y: 337.8, z: -69.91 }, r = (await shown(at)).for(6); expect(r && gap(r, at), JSON.stringify(r)).toBeGreaterThan(1.5); }, 60_000);
it('is there on ground that belongs to no district', async () => { const at = { x: -47.1, y: 250, z: 144 }, r = (await shown(at)).for(6); expect(r && gap(r, at), JSON.stringify(r)).toBeGreaterThan(1.5); }, 60_000);
it('leads to a goal on ground that belongs to no district', async () => { const goal = { x: -47.1, y: 250, z: 144 }, r = await follows(spot('west-market', 'stop'), goal); expect(whose(goal, null, CARDS)).toBeFalsy(); expect(r.left, JSON.stringify(r)).toBeLessThan(3.1); }, 60_000);
// (at the Drowned Market's wall the way up takes the page 4 s to find, and whoever ran about asked anew every 3 s: he never got an answer, and stood two minutes under an arrow through the wall)
it.each([[158.7, 154.4], [162, 88.8]])('comes in some seconds as the page works it out, though he runs about, from the Drowned Market at %f, %f', async (x, z) => {
  for (const id of nav.loaded) nav.drop(id); const hero = { pos: { x, y: 64, z }, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: spot('red-door', 'stop') }, /* (and one that nobody can walk to) */ { id: 'r', name: 'R', kind: 'side', state: 'running', lines: [], at: { x: 158.4, y: 223, z: 60 } }]);
  const round = new Wide(nav, ways, WIDE.reach), run = (await part.begin({ game: { hero }, mmo, fight: { nav }, visit: { quests: { done: () => true } } } as never))!; let first = Infinity;
  for (let i = 0; i < 60 * 30 && first === Infinity; i++) { round.tick(hero.pos); run.tick!(1 / 60); const s = i / 60 * 0.9; hero.pos = { x: x + 5 * Math.sin(s), y: 64, z: z + 5 * Math.cos(s) }; const at = mmo.roads[0]?.at; if (i > 60 && at && Math.abs(at.y - 64) < 8 && at.y !== 104) first = i / 60; }
  expect(first).toBeLessThan(9);
}, 60_000);
it('and points at something true from the first moment, never through the wall at the gate overhead', async () => {
  for (const id of nav.loaded) nav.drop(id); for (const id of ways.ids) all.gates(id, ways.gates(id)); const hero = { pos: { x: 158.7, y: 64, z: 154.4 }, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: spot('red-door', 'stop') }]);
  const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos)); const run = (await part.begin({ game: { hero }, mmo, fight: { nav: { far: nav, trips: all.trips } }, visit: { quests: { done: () => true } } } as never))!, seen: number[] = [];
  for (let i = 0; i < 60 * 4; i++) { round.tick(hero.pos); run.tick!(1 / 60); const at = mmo.roads[0]?.at; if (at) seen.push(at.y); } expect(seen.length).toBeGreaterThan(100); expect(Math.max(...seen)).toBeLessThan(80);
}, 60_000);
it('through the gap to the last street it leads on, up to the tower\'s stair, and not down into the gorge', async () => {
  const end = { x: -188, y: 400.11, z: -196.4 }, mmo = new Mmo(), hero = { pos: { ...GAP_AT }, grounded: true }; for (const id of nav.loaded) nav.drop(id); for (const id of ways.ids) all.gates(id, ways.gates(id)); const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos));
  const run = (await part.begin({ game: { hero }, mmo, fight: { nav: { far: nav, trips: all.trips } }, visit: { quests: { done: () => true } } } as never))!;
  for (let i = 0; i < 60 * 30 && gap(hero.pos, end) > 3; i++) {
    mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: leads(end, hero.pos) }]); while (!round.tick(hero.pos)); run.tick!(1 / 60); const to = mmo.roads[0]?.at; if (!to) continue; const d = gap(hero.pos, to) || 1, k = Math.min(1, 0.1 / d); hero.pos = { x: hero.pos.x + (to.x - hero.pos.x) * k, y: 400.11, z: hero.pos.z + (to.z - hero.pos.z) * k };
    // (the boards stand at z -166, but for the gap)
    if (Math.abs(hero.pos.z + 166) < 0.3) expect(Math.abs(hero.pos.x - GAP_AT.x), JSON.stringify(hero.pos)).toBeLessThan(0.6);
  }
  expect(gap(hero.pos, end), JSON.stringify(hero.pos)).toBeLessThan(3.1);
}, 60_000);
it('is asked anew after a fall', async () => {
  const foot = { x: -167.5, y: 253.13, z: -54 }, it = await shown(foot); let top = it.for(3)!;
  for (let n = 0; n < 400 && it.hero.pos.y < 284; n++) { const p = it.hero.pos, d = gap(p, top) || 1, k = Math.min(1, 1.2 / d), on = all.nearest({ x: p.x + (top.x - p.x) * k, y: p.y + (top.y - p.y) * k, z: p.z + (top.z - p.z) * k }, 1.5); if (on) it.hero.pos = { ...on }; top = it.for(0.25)!; }
  expect(it.hero.pos.y).toBeGreaterThan(283); it.hero.pos = { ...foot }; const r = it.for(4)!; expect(Math.abs(r.y - foot.y), JSON.stringify(r)).toBeLessThan(8);
}, 60_000);
