// To where the late missions wait for him the arrow knows the whole way on foot. (24 December 2026: The Cut began on a roof under a balustrade that holds him, and Both Hands behind a board wall whose gap the
// felt floors don't know: the arrow pointed through the air, or down into the gorge.) In the page itself: tools/walks/arrow-knows.mjs.
import { expect, it } from 'vitest';
import { BOARDS, GAP } from '../../src/districts/last-stair/plan';
import { LAST, LAST_MARKS } from '../../src/one/m20/where';
import { GAP_AT, leads, THROUGH } from '../../src/one/stories/city/both-hands';
import { BALUSTRADE } from '../../src/one/stories/city/the-cut';
import { Physics } from '../../src/core/physics';
import { CARDS, whose } from '../../src/zone/city/district';
import type { Solid } from '../../src/core/place';
import { shuts } from '../../src/zone/city/edge';
import { Mmo } from '../../src/mmo/state';
import part, { CLIMBS, LEAP } from '../../src/zone/open/road';
import { FOOT, MARKS, ONTO, toHer, upTo } from '../../src/one/m16/ridge';
import { SPAN } from '../../src/districts/kite-roofs/ridge';
import { Wide, WIDE } from '../../src/ways/wide';
import { ROOF_DOWN } from '../../src/districts/red-door/roof-homes';
import { OUT } from '../../src/one/m4/where';
import { long } from '../../src/zone/city/road';
import { all, follows, gap, nav, spot, ways } from './follows';

it.each([['The Cut, from the stair up the cliff', { x: 171.9, y: 392.3, z: -107.7 }, BALUSTRADE], ['The Cut, from the travel stop', spot('kite-roofs', 'stop'), BALUSTRADE],
  ['Both Hands, from the stop under it', spot('last-stair', 'shelf'), GAP_AT], ['Both Hands, from Engine Row', spot('engine-row', 'stop'), GAP_AT], ['Both Hands, from the Hanging Village', spot('hanging-village', 'stop'), GAP_AT]] as const)('%s', async (_, from, goal) => {
  const r = await follows(all.nearest(from, 3)!, goal); expect(r.left, JSON.stringify(r)).toBeLessThan(3.1); expect(r.steps).toBeLessThan(1500);
}, 60_000);
// (24 December 2026: under the roof homes he ran about for two minutes, with the arrow on the table 31 m over him)
it.each([['the red door', 'door'], ['the travel stop', 'stop']])('to the table on the roof beside the theatre it leads by the stair\'s door, from %s', async (_, from) => {
  const table = { x: 158.4, y: 223.1, z: 16.2 }, door = spot('red-door', 'roof-door'), r = await follows(all.nearest(spot('red-door', from), 3)!, table, door); expect(gap(r.at, door), JSON.stringify(r)).toBeLessThan(3.1); expect(gap(table, spot('red-door', 'roof'))).toBeLessThan(45);
}, 60_000);
// (at the stair's own door the tracker said "160 m on foot": 31 m up counted as a stair he climbs)
it('and it counts that stair from door to door, up and down', () => {
  const table = { x: 158.4, y: 223.1, z: 16.2 }, door = spot('red-door', 'roof-door'), stop = spot('red-door', 'stop'); expect(long(door, [], table)).toBeLessThan(30); expect(long(table, [], door)).toBeLessThan(45);
  expect(long(stop, [], table)).toBeLessThan(long(stop, [], door) + 30); /* (what lies as high and is not that roof is counted as before) */ const stair = { x: 131.4, y: 224.4, z: -36.4 }; expect(long(stop, [], stair)).toBeGreaterThan(100);
});
it('and from up there to the door that leads down again, not over the edge', async () => {
  expect(gap(CLIMBS[0]![3], ROOF_DOWN)).toBeLessThan(0.01); const r = await runs({ x: 157.6, y: 223, z: 10.3 }, spot('hum-street', 'stop'), 12); expect(gap(r.pos, ROOF_DOWN), JSON.stringify(r)).toBeLessThan(2); expect(gap(r.at, ROOF_DOWN)).toBeLessThan(1);
}, 60_000);
it('but in the middle of a beat it leaves the way to the beat: in mission 4 he flies from that roof', async () => {
  const start = { x: 157.6, y: 223, z: 10.3 };
  const r = await runs(start, OUT, 1, null, M8, true);
  expect(gap(r.at, ROOF_DOWN), JSON.stringify(r)).toBeGreaterThan(5);
  // The roof now has a bend at 154.5, 223, 7.5. From here a straight
  // line to the door leaves the path. Check the first safe turn, then
  // follow the arrow round it and all the way to the same stair.
  const first = await runs(start, OUT, 1);
  const route = all.path(start, ROOF_DOWN, 20_000, true)!;
  expect(gap(first.at, route[0]!), JSON.stringify(first)).toBeLessThan(1);
  expect(all.lineClear(all.nearest(start, 1)!, first.at)).toBe(true);
  const w = await runs(start, OUT, 12);
  expect(gap(w.pos, ROOF_DOWN), JSON.stringify(w)).toBeLessThan(2);
  expect(gap(w.at, ROOF_DOWN), JSON.stringify(w)).toBeLessThan(1);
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
async function shown(at: { x: number; y: number; z: number }, goal = GALLERY) {
  for (const id of nav.loaded) nav.drop(id); const hero = { pos: { ...at }, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
  const round = new Wide(nav, ways, WIDE.reach), run = (await part.begin({ game: { hero }, mmo, fight: { nav }, visit: { quests: { done: () => true } } } as never))!;
  return { hero, for: (s: number) => { for (let i = 0; i < s * 4; i++) { while (!round.tick(hero.pos)); run.tick!(0.25); nav.work(1e6); } return mmo.roads[0]?.at ?? null; } };
}
it.each([[-178.85, 337.8, -69.91], [-178.5, 337.8, -69.7]])('never holds up somebody at a corner that he can only come near to: %f, %f, %f', async (x, y, z) => { const r = await runs({ x, y, z }, GALLERY, 10); expect(gap(r.pos, { x, y, z }), JSON.stringify(r)).toBeGreaterThan(8); }, 60_000);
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
// (mission 8, 24 December 2026: 50 minutes on a stair of Coffin Row that folds back, half an hour on bare rock over the river, and on a ledge under Temple Street's head)
const M8 = (m: string): boolean => /^m[1-7]$/.test(m);
async function runs(from: V3, goal: V3, secs: number, side: V3 | null = null, done = M8, played = false) {
  for (const id of ways.ids) all.gates(id, ways.gates(id)); for (const id of nav.loaded) nav.drop(id); const hero = { pos: { ...from }, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'm8', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }, ...(side ? [{ id: 'side', name: 'S', kind: 'side' as const, state: 'running' as const, lines: [], at: side }] : [])]);
  const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos)); const run = (await part.begin({ game: { hero }, mmo, fight: { nav: { far: nav, trips: all.trips } }, visit: { quests: { done } }, played } as never))!; let at: V3 | null = null;
  // (he runs straight at the point, and stands when he is within a hand of it)
  for (let i = 0; i < 60 * secs; i++) { round.tick(hero.pos); run.tick!(1 / 60); at = mmo.roads[0]?.at ?? null; if (!at || i < 60 || gap(hero.pos, at) < 0.3) continue; const k = Math.min(1, 0.1 / gap(hero.pos, at)), to = { x: hero.pos.x + (at.x - hero.pos.x) * k, y: hero.pos.y + (at.y - hero.pos.y) * k, z: hero.pos.z + (at.z - hero.pos.z) * k }, on = all.nearest(to, 0.8); if (on) hero.pos = { ...to, y: on.y }; }
  return { pos: hero.pos, at: at!, long: mmo.roads[0]?.long ?? 0, two: mmo.roads.length > 1 };
}
type V3 = { x: number; y: number; z: number };
it.each([[-99.9, 186.6, -117.5], [-99.5, 186.5, -117.8]])('leads up a stair that folds back, from %f, %f, %f', async (x, y, z) => { const r = await runs({ x, y, z }, { x: 173.5, y: 192, z: 61.9 }, 45); expect(r.pos.y, JSON.stringify(r)).toBeGreaterThan(205); }, 60_000);
it.each([[-105.6, 152.1, -26.5], [-85.1, 120.6, -124.8]])('leads down to the next floor with a way from where nothing leads on: %f, %f, %f', async (x, y, z) => {
  const r = await runs({ x, y, z }, { x: -103.6, y: 110.05, z: -20.6 }, 9), on = all.nearest(r.at, 1)!; expect(on, JSON.stringify(r)).toBeTruthy(); expect(r.at.y).toBeLessThan(y - 1); expect(Math.hypot(r.at.x - x, r.at.z - z)).toBeLessThan(31);
  expect(all.trip(on, { x: -103.6, y: 110.05, z: -20.6 }, all.pieceAt({ x: -103.6, y: 110.05, z: -20.6 }, 4)!), JSON.stringify(r)).toBeTruthy();
}, 60_000);
it.each([['at the gap', [-8.9, 251.9, 25]], ['beside the brake', [6, 251.9, 21.3]]] as const)('points straight at the other car over the city in mission 1, %s', async (_, [x, y, z]) => {
  const brake = { x: 7.2, y: 253.2, z: 22.5 }, r = await runs({ x, y, z }, brake, 2); expect(r.at).toEqual(brake); expect(r.long).toBeCloseTo(gap({ x, y, z }, brake), 1);
});
it.each([['the stair up the cliff', [159, 330, -103]], ['the landing where he hung', [171.6, 386.9, -107.7]], ['the travel stop', [172.5, 395.1, -163.5]]] as const)('leads under the iron to the roofs in mission 16, from %s', async (_, [x, y, z]) => {
  const roof = MARKS.start!.at, under = upTo({ x, y, z }, roof); expect(gap(under, roof)).toBeGreaterThan(8); const r = await runs({ x, y, z }, under, 110); expect(gap(r.pos, under), JSON.stringify(r)).toBeLessThan(2.5); expect(upTo(r.pos, roof)).toBe(ONTO); expect(upTo({ ...roof }, roof)).toBe(roof);
}, 90_000);
it.each([[105], [113], [119], [123]])('from the ditch round the opening of the first square it points at the deck, far enough off to be seen, at z %f', async (z) => {
  const from = { x: 10.7, y: 249, z }, r = await runs(from, { x: 173.5, y: 192, z: 61.9 }, 3), on = all.nearest(r.at, 1)!; expect(on, JSON.stringify(r)).toBeTruthy(); expect(on.y).toBeCloseTo(250, 0); /* (by the iron steps he may be up there by then) */ if (r.pos.y < 249.8) expect(gap(r.pos, r.at)).toBeGreaterThan(2.6); expect(gap(r.pos, r.at)).toBeLessThan(8);
}, 60_000);
it('and from the ledge beside Red Door\'s south steps back up to the street, not out over the edge', async () => {
  const r = await runs({ x: 175, y: 190.6, z: 65 }, { x: 153.4, y: 192.1, z: 32.8 }, 3); expect(r.at.y, JSON.stringify(r)).toBeCloseTo(192, 0); expect(gap(r.pos, r.at)).toBeGreaterThan(2.6); expect(gap(r.pos, r.at)).toBeLessThan(8);
}, 60_000);
// (mission 15, 24 December 2026: with a side job behind him on the square he ran to and fro at the gate to West Market until he gave up. Both goals had one memory of the gates he had come through)
it('leads on through a gate though a side job lies back behind it', async () => {
  const gallery = { x: -175.6, y: 362.55, z: -154.2 }, r = await runs({ x: -13.5, y: 250, z: 122.5 }, gallery, 30, spot('dragon-gate', 'stop'), (m) => /^m([1-9]|1[0-4])$/.test(m)); expect(r.two, 'both are shown').toBe(true); expect(r.pos.x, JSON.stringify(r)).toBeLessThan(-90);
}, 60_000);
it('and over Goodnight Bridge to the last street, with a side job behind him: in mission 20 he turned round there until the time was up', async () => {
  const r = await runs({ x: -169.6, y: 337.8, z: -60.5 }, { x: -186.51, y: 400.1, z: -164.9 }, 16, { x: -189.4, y: 331.4, z: -67.6 }, (m) => /^m(1?[1-9]|10)$/.test(m)); expect(r.two).toBe(true); expect(r.pos.z, JSON.stringify(r)).toBeLessThan(-105);
}, 60_000);
it('is asked anew after a fall', async () => {
  const foot = { x: -167.5, y: 253.13, z: -54 }, it = await shown(foot); let top = it.for(3)!;
  for (let n = 0; n < 400 && it.hero.pos.y < 284; n++) { const p = it.hero.pos, d = gap(p, top) || 1, k = Math.min(1, 1.2 / d), on = all.nearest({ x: p.x + (top.x - p.x) * k, y: p.y + (top.y - p.y) * k, z: p.z + (top.z - p.z) * k }, 1.5); if (on) it.hero.pos = { ...on }; top = it.for(0.25)!; }
  expect(it.hero.pos.y).toBeGreaterThan(283); it.hero.pos = { ...foot }; const r = it.for(4)!; expect(Math.abs(r.y - foot.y), JSON.stringify(r)).toBeLessThan(8);
}, 60_000);
it('a long way on foot says how near the next travel stop is, and keeps silent while a beat plays and on a short one', async () => {
  const says = async (from: V3, goal: V3, played: boolean): Promise<(string | undefined)[]> => { for (const id of nav.loaded) nav.drop(id); const hero = { pos: { ...from }, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'side', state: 'running', lines: [], at: goal }]); const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos)); const run = (await part.begin({ game: { hero }, mmo, fight: { nav }, visit: { quests: { done: () => true } }, played } as never))!; for (let i = 0; i < 8; i++) { run.tick!(0.25); nav.work(1e6); } return mmo.roads.map((r) => r.says); };
  const far = [spot('west-market', 'stop'), spot('kite-roofs', 'stop')] as const, off = { ...far[0], x: far[0].x + 6 }; expect(await says(off, far[1], false)).toEqual([expect.stringMatching(/^Quicker: /)]); expect(await says(off, far[1], true)).toEqual([undefined]); expect(await says(off, spot('west-market', 'stop'), false)).toEqual([undefined]);
}, 60_000);
// (24 December 2026: with each new street at the river's height there was more ground to look over before the search climbed; it gave up, and the arrow pointed at the gate 128 m overhead)
it('up the long stair under Red Door from its very foot', async () => { const r = await follows({ x: 134, y: 64, z: 50 }, spot('red-door', 'stop'), spot('stair-below-red-door', 'middle')); expect(gap(r.at, spot('stair-below-red-door', 'middle')), JSON.stringify(r)).toBeLessThan(3.1); }, 60_000);
it('a goal close by on his own floor it shows itself, if nothing stands between and there is ground all the way', async () => {
  const from = { x: -72.7, y: 65, z: 76.8 }, goal = { x: -73.6, y: 65, z: 73.7 }, shows = async (wall: boolean, floor: boolean): Promise<number> => { for (const id of nav.loaded) nav.drop(id); const hero = { pos: from, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]); const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos)); const phys = { cast: (_x: number, _y: number, _z: number, _dx: number, dy: number) => (dy ? floor : wall) || null }, run = (await part.begin({ game: { hero }, mmo, fight: { nav, phys }, visit: { quests: { done: () => true } } } as never))!; for (let i = 0; i < 4; i++) run.tick!(0.25); return mmo.roads[0]!.long; };
  expect(await shows(false, true)).toBeCloseTo(gap(from, goal), 5); expect(await shows(true, true)).toBeGreaterThan(20); expect(await shows(false, false)).toBeGreaterThan(20);
}, 60_000);
it('where nothing leads to it at all it points at the nearest floor he can get to, not at the thing over his head', async () => {
  // (the nest on the tea terraces: a hook leads up there, and no floor)
  const from = spot('tea-terraces', 'stop'), goal = spot('tea-terraces', 'nest'), r = await runs(from, goal, 12); expect(all.nearest(goal, 2)).toBeTruthy(); expect(gap(r.at, goal), JSON.stringify([r, from, goal])).toBeGreaterThan(1); expect(all.nearest(r.at, 1)).toBeTruthy(); expect(gap(r.pos, goal)).toBeLessThan(gap(from, goal));
  // (and a goal in the air, with no floor under it: then at itself, and nothing breaks)
  const air = { x: from.x + 14, y: from.y + 30, z: from.z + 4 }; expect(all.nearest(air, 4)).toBeNull(); expect((await runs(from, air, 4)).at).toEqual(air);
}, 60_000);
it('in a lift it shows the end he rides to, not the streets he passes, and counts the way from there', async () => {
  const [top, foot] = CARDS.find((c) => c.id === 'kite-lift')!.rides![0]!, at = (k: number): V3 => ({ x: foot.x + (top.x - foot.x) * k, y: foot.y + (top.y - foot.y) * k, z: foot.z + (top.z - foot.z) * k }), goal = spot('kite-roofs', 'stop');
  for (const k of [.3, .5, .72, .8]) { const up = await runs(at(k), goal, 0.6), down = await runs(at(k), spot('hum-street', 'stop'), 0.6); expect(gap(up.at, top), `${k} up ${JSON.stringify(up)}`).toBeLessThan(1); expect(up.long).toBeLessThan(320); expect(gap(down.at, foot), `${k} down ${JSON.stringify(down)}`).toBeLessThan(1); }
}, 60_000);
// (The Cut, 24 December 2026, twice: from the foot of the stair to the footbridge a fight drove him in under it, and with the landing 5.7 m over his head he ran against the stair from behind)
it('does not take the landing over his head for the way, when he was driven under the stair', async () => {
  const s = await shown(all.nearest({ x: 203.4, y: 395, z: -141.2 }, 2)!, BALUSTRADE), up = s.for(6)!; expect(up.y, JSON.stringify(up)).toBeGreaterThan(395.3);
  for (const z of [-128.8, -131]) { s.hero.pos = { ...all.nearest({ x: 203.4, y: 395, z }, 2)! }; expect(s.hero.pos.y).toBeLessThan(396); const at = s.for(4)!; expect(at.y, `${z} ${JSON.stringify(at)}`).toBeLessThan(396.5); }
}, 60_000);
// (Supper, 24 December 2026: over fifty times down the shaft and up again, until the time was up)
it.each([[-173.6, 96.6], [-176, 96.6], [-174.8, 95.4]])('out of the lift at its head in Temple Yard it leads into the street, not down the shaft again: %f, %f', async (x, z) => {
  const r = await runs({ x, y: 110.1, z }, GALLERY, 3); expect(r.at.y, JSON.stringify(r)).toBeGreaterThan(105); const lift = CARDS.find((c) => c.id === 'temple-yard')!.rides![0]!, foot = await runs({ ...lift[1] }, GALLERY, 1); expect(foot.long, JSON.stringify(foot)).toBeGreaterThan(r.long);
}, 60_000);
const UNDER_THEM = { x: 97.5, y: 64, z: 190.5 };
// (the bare cliff over Sparrow Town: the arrow went down, and nothing told him that he may)
it.each([[91, 148.1, 175.8], [94.5, 113.9, 197.9], [89.6, 113, 198.5]])('where only a leap leads on it says so, but not in a fight, not over water, not without the umbrella and not in a street: %f, %f, %f', async (x, y, z) => {
  for (const id of ways.ids) all.gates(id, ways.gates(id)); const says = async (pos: V3, more: object, calm = true, goal: V3 = UNDER_THEM): Promise<{ says?: string; at: V3 } | undefined> => {
    for (const id of nav.loaded) nav.drop(id); const hero = { pos: { ...pos }, grounded: true, umbrella: true, ...more }, mmo = new Mmo(), round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos)); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
    const run = (await part.begin({ game: { hero }, mmo, calm, fight: { nav: { far: nav, trips: all.trips } }, visit: { quests: { done: M8 } } } as never))!; for (let i = 0; i < 24; i++) { run.tick!(0.25); nav.work(20_000); } return mmo.roads[0];
  };
  const on = { x, y, z }, r = await says(on, {}); expect(r?.says, JSON.stringify(r)).toBe(LEAP); expect(all.nearest(r!.at, 1), 'a floor to land on').toBeTruthy(); expect(r!.at.y).toBeLessThan(y - 4);
  expect((await says(on, {}, false))?.says).not.toBe(LEAP); expect((await says(on, { umbrella: false }))?.says).not.toBe(LEAP); expect((await says(on, { hook: {} }))?.says, 'under an iron').not.toBe(LEAP); expect((await says(on, {}, true, { ...spot('kite-roofs', 'stop') }))?.says, 'goal over him').not.toBe(LEAP); expect((await says(on, { catches: { water: () => ({}) } }))?.says, 'over water').not.toBe(LEAP); expect((await says(spot('red-door', 'stop'), {}))?.says).not.toBe(LEAP);
}, 100_000);
// (Their Windows, 24 December 2026: a step before the footbridge to her the arrow led back down to the street, a dozen times in eight minutes)
it('from the footbridge\'s foot it leads up the footbridge, and all along it', async () => {
  for (const p of [FOOT, { x: 198.7, y: 410, z: -148.2 }, ...SPAN.slice(2).map((s) => ({ ...s }))]) { const goal = toHer(p), r = await runs(p, goal, 0.5); expect(gap(r.at, p.y > SPAN[0]!.y - 0.9 ? goal : SPAN[0]!), JSON.stringify([p, r])).toBeLessThan(1); expect(r.long).toBeLessThan(35); }
}, 60_000);
// (the folded stair in the Hanging Village, 24 December 2026, two runs: 0.9 m past the corner he stood beside the next flight, with the arrow at its foot)
it('shows him the way back to the head of the flight, however long the answer took', async () => {
  for (const id of ways.ids) all.gates(id, ways.gates(id)); for (const id of nav.loaded) nav.drop(id); const hero = { pos: { x: -176.9, y: 343.8, z: -156.5 }, grounded: true }, mmo = new Mmo(), round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos)); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: spot('kite-roofs', 'stop') }]);
  const run = (await part.begin({ game: { hero }, mmo, fight: { nav: { far: nav, trips: all.trips } }, visit: { quests: { done: M8 } } } as never))!; for (let i = 0; i < 6; i++) run.tick!(0.25); nav.work(1e6); run.tick!(0.25); run.tick!(0.25);
  const at = mmo.roads[0]!.at; expect(at.y, JSON.stringify(at)).toBeCloseTo(343.8, 0); expect(gap(at, hero.pos)).toBeLessThan(1.5);
}, 60_000);
// (from The Four Towers to Sparrow Town, 24 December 2026: 72 s at a railing before the gate, 28 m from the goal. He stood on its outer side, and the way was measured from the floor on the inner one)
// (`there`: so near he takes himself to be there, and stands still)
it.each([[188.1, 189.2, 0.05], [188.4, 182, 0.05], [190, 178, 0.05], [188.1, 189.2, 0.4], [190, 178, 0.4]])('goes round the end of the railing at the gate into Sparrow Town, from %f, %f, there at %f m', async (x, z, there) => {
  const by = 'the railing', rail = { x: 188.55, y: 103.56, z: 189.73, hx: 0.75, hy: 0.56, hz: 0.05, rot: { x: 0, y: -0.6950976605020645, z: 0, w: 0.7189153235010065 }, tone: 'wall' } as Solid, s = shuts(rail); for (const n of [all, nav]) n.close(s.min, s.max, by, s.on, s.core);
  // (the same railing for his body: 5 cm to each side of x 188.55, from z 188.98 to 190.48, 1.1 m high)
  const hits = (px: number, pz: number, wide: number): boolean => Math.hypot(Math.max(0, Math.abs(px - 188.55) - 0.05), Math.max(0, 188.98 - pz, pz - 190.48)) <= wide, phys = { cast: (a: number, y: number, c: number, dx: number, dy: number, dz: number, far: number): { t: number } | null => { /* (it says how far off, as the real one does: the arrow measures the step up with it) */ if (dy < -0.99) return { t: 0.9 }; for (let k = 0; k <= far; k += 0.02) if (y + dy * k < 104.12 && hits(a + dx * k, c + dz * k, 0)) return { t: k }; return null; } };
  try {
    for (const id of ways.ids) all.gates(id, ways.gates(id)); for (const id of nav.loaded) nav.drop(id); const goal = all.nearest({ x: 191, y: 103, z: 216 }, 3)!, hero = { pos: { x, y: z > 188 ? 103.2 : 104, z }, grounded: true }, mmo = new Mmo(), round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos)); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
    const run = (await part.begin({ game: { hero }, mmo, fight: { nav: { far: nav, trips: all.trips }, phys }, visit: { quests: { done: M8 } } } as never))!, trail: string[] = []; let stood = 0;
    for (let i = 0; i < 60 * 20; i++) { if (gap(hero.pos, goal) < 3) break; round.tick(hero.pos); run.tick!(1 / 60); nav.work(20_000); const at = mmo.roads[0]?.at; if (!at) continue; const d = Math.hypot(at.x - hero.pos.x, at.z - hero.pos.z), k = Math.min(1, 0.08 / d); if (d < there) stood++; if (i < 60 || d < there) continue; if (i % 30 === 0) trail.push([hero.pos.x, hero.pos.z, at.x, at.z].map((v) => v.toFixed(1)).join(' '));
      const nx = hero.pos.x + (at.x - hero.pos.x) * k, nz = hero.pos.z + (at.z - hero.pos.z) * k; /* (straight on, or along the railing, as a body slides) */ const free = [[nx, nz], [hero.pos.x, nz], [nx, hero.pos.z]].find(([a, c]) => !hits(a!, c!, 0.32)); if (free) hero.pos = { x: free[0]!, y: all.nearest({ x: free[0]!, y: hero.pos.y, z: free[1]! }, 1.5)?.y ?? hero.pos.y, z: free[1]! }; }
    expect(gap(hero.pos, goal), trail.join(' | ')).toBeLessThan(3); /* (2.5 s, not 2: he now slides along to the railing's northern end instead of turning back to the southern one, and pauses once at the corner there) */ expect(stood, trail.join(' | ')).toBeLessThan(60 * 2.5);
  } finally { for (const n of [all, nav]) n.open(by); }
}, 60_000);
it('takes nobody at the end of the village\'s first row for somebody in the great wheel\'s basket, 60 m over him', () => {
  for (let z = -94; z <= -87; z += .5) { const p = all.nearest({ x: -178, y: 339.7, z }, 1); if (p) expect(whose(p, null)?.id, `z ${z}`).not.toBe('village-wheel'); } expect(whose(spot('village-wheel', 'lift'), null)?.id).toBe('village-wheel');
});
it('leads Engine Row to The Four Towers past the great wheel', async () => { for (const id of ways.ids) all.gates(id, ways.gates(id)); const first = (id: string): string => { const c = CARDS.find((q) => q.id === id)!; return Object.keys(c.stops ?? {}).find((k) => c.spots[k])!; }; expect((await follows(spot('engine-row', first('engine-row')), spot('four-towers', first('four-towers')))).left).toBeLessThan(3.1); }, 60_000);
// (mission 16, 24 December 2026: the stair up the cliff from The Four Towers)
it.each([[166.7, 387.3, -127.5], [165.5, 392.3, -126.5], [165.5, 389.6, -132]])('up the stair up the cliff it leads to the Kite Roofs: %f, %f, %f', async (x, y, z) => { const under = upTo({ x, y, z }, MARKS.start!.at), r = await runs({ x, y, z }, under, 40); expect(gap(r.pos, under), JSON.stringify(r)).toBeLessThan(2.5); }, 60_000);
// (mission 15, 24 December 2026: on the hanging boards the arrow pointed at the street 5.6 m under them, wherever a corner of the way ahead was open)
it.each([['a corner open', 2, true, true], ['half of it open', 5, true, false], ['a corner open, and nothing played', 2, false, false]] as const)('on the boards under the houses it points at the beat\'s own next step: %s', async (_, open, played, straight) => {
  const y = 330.6, x = -173.9, z = -112, goal = { x, y, z: z + 7 }, board = (from: number, to: number): { x: number; y: number; z: number; hx: number; hy: number; hz: number } => ({ x, y: y - 0.1, z: (from + to) / 2, hx: 0.6, hy: 0.1, hz: (to - from) / 2 });
  const phys = await Physics.create(); phys.addStatic([board(z - 2, z + 1), board(z + 1 + open, z + 9)]); phys.refreshQueries(); for (const id of ways.ids) all.gates(id, ways.gates(id));
  const hero = { pos: { x, y, z }, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'm15', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]); for (const id of nav.loaded) nav.drop(id); const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos)); const run = (await part.begin({ game: { hero }, mmo, fight: { phys, nav: { far: nav, trips: all.trips } }, visit: { quests: { done: M8 } }, played } as never))!;
  for (let i = 0; i < 120; i++) { round.tick(hero.pos); run.tick!(1 / 60); } const at = mmo.roads[0]?.at; if (straight) expect(at).toEqual(goal); else expect(at).not.toEqual(goal); run.end!();
}, 60_000);
// (mission 19, 24 December 2026: thrown over the side of the stair he landed on a ledge behind a house. For 75 s the arrow pointed by turns at three places of the stair on the other side of the house's wall; the other way he could have walked off)
it.each([['down to the stop', true, null], ['up to the playhouse, as in the mission', true, { x: 47, y: 207, z: -87 }], ['were there no house', false, null]] as const)('from the ledge behind the house in Sparrow Town it never points through the wall: %s', async (_, house, to) => {
  const wall = { x: 201, y: 188, z: 182.85, hx: 14, hy: 6, hz: 0.45 }, phys = await Physics.create(); phys.addStatic([{ x: 199.3, y: 184.3, z: 184.8, hx: 1.9, hy: 0.1, hz: 1 }, ...(house ? [wall] : [])]); phys.refreshQueries(); for (const id of ways.ids) all.gates(id, ways.gates(id));
  const hero = { pos: { x: 201, y: 184.4, z: 183.7 }, grounded: true }, mmo = new Mmo(), goal = to ?? spot('sparrow-town', 'stop'); mmo.log('test', [{ id: 'm19', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]); for (const id of nav.loaded) nav.drop(id); const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos));
  const run = (await part.begin({ game: { hero }, mmo, fight: { phys, nav: { far: nav, trips: all.trips } }, visit: { quests: { done: M8 } }, played: true } as never))!, seen: V3[] = []; for (let i = 0; i < 60 * 12; i++) { round.tick(hero.pos); run.tick!(1 / 60); const at = mmo.roads[0]?.at; /* (before the first answer is there it shows a floor far below him for a moment) */ if (i > 30 && at && !seen.some((s) => gap(s, at) < 0.3)) seen.push({ ...at }); } run.end!();
  expect(seen.length, 'it shows something').toBeGreaterThan(0); const behind = seen.filter((s) => s.z < wall.z && gap(s, goal) > 1); if (house) expect(behind, JSON.stringify(seen)).toEqual([]); else expect(behind.length, JSON.stringify(seen)).toBeGreaterThan(0);
}, 60_000);
// (the same house further down, in other tries of the same mission: two shops' roofs outside the stair's south wall. His real body walks off them to the south; to the north he only leans against the wall, and to the east or west he stays on the lower one)
const ROOFS = [
  ['51 m under it', { x: 203.5, y: 133.4, z: 183.9 }, [{ x: 201.4, y: 133.3, z: 184.6, hx: 3.1, hy: 0.1, hz: 1.4 }, { x: 201.45, y: 132.5, z: 182.75, hx: 4.85, hy: 8.5, hz: 0.6 }], 75, 200],
  ['111 m under it', { x: 199.2, y: 73.1, z: 183.9 }, [{ x: 199.4, y: 73, z: 184.6, hx: 2.2, hy: 0.1, hz: 1.3 }, { x: 197.6, y: 73.75, z: 183.03, hx: 4.5, hy: 10.25, hz: 0.6 }, { x: 195.25, y: 74.5, z: 184.6, hx: 1.6, hy: 1.4, hz: 1 }, { x: 201.8, y: 69.4, z: 186, hx: 0.2, hy: 5.6, hz: 2.6 }], 75, 285],
] as const;
it.each(ROOFS.flatMap(([name, at, solids, from, to]) => ([['down to the stop', null], ['up to the playhouse, as in the mission', { x: 47, y: 207, z: -87 }]] as const).map(([what, goal]) => [name, what, at, solids, from, to, goal] as const)))('from the shop roof %s the arrow leads off the open side: %s', async (_, __, pos, solids, from, until, to) => {
  const phys = await Physics.create(); phys.addStatic(solids.map((b) => ({ ...b }))); phys.refreshQueries(); for (const id of ways.ids) all.gates(id, ways.gates(id));
  const hero = { pos: { ...pos }, grounded: true }, mmo = new Mmo(), goal = to ?? spot('sparrow-town', 'stop'); mmo.log('test', [{ id: 'm19', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]); for (const id of nav.loaded) nav.drop(id); const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos));
  const run = (await part.begin({ game: { hero }, mmo, fight: { phys, nav: { far: nav, trips: all.trips } }, visit: { quests: { done: M8 } }, played: true } as never))!, seen: V3[] = []; for (let i = 0; i < 60 * 12; i++) { round.tick(hero.pos); run.tick!(1 / 60); const at = mmo.roads[0]?.at; if (i > 30 && at && !seen.some((s) => gap(s, at) < 0.3)) seen.push({ ...at }); } run.end!();
  expect(seen.length, 'it shows something').toBeGreaterThan(0); /* (0 is south, 90 east, 180 north) */ const barred = seen.filter((s) => { const a = (Math.atan2(s.x - hero.pos.x, s.z - hero.pos.z) * 180 / Math.PI + 360) % 360; return a > from && a < until; }); expect(barred, JSON.stringify(seen)).toEqual([]);
}, 60_000);
// (mission 16, 24 December 2026: four minutes in the street beside the stair up the cliff, with the arrow on the landing over him)
it.each([[164.3, 390.5, -127], [162.5, 390.5, -127.5], [163.9, 390.5, -127.8], [168.5, 390.5, -125.4], [165.4, 390.5, -124.5]])('beside the stair up the cliff to the Kite Roofs it never lies on the landing over him: %f, %f, %f', async (x, y, z) => {
  const r = await runs({ x, y, z }, upTo({ x, y, z }, MARKS.start!.at), 3); expect(r.at.y, JSON.stringify(r)).toBeLessThan(y + 0.5); expect(r.at.y).toBeGreaterThan(y - 4.1);
}, 60_000);
// (whoever is thrown down anywhere. Of 61 floors taken by chance, all with a way on foot, he came there from 59; at the two others the arrow showed a free corner, and the follower here stood still, once before a kerb. These four are out of them, from the lowest streets to the highest)
it.each([['round-hall', 2, 4.1, 21], ['black-streets', -49, 26, 121], ['kite-roofs', 175, 395.1, -109.5], ['last-stair', -208, 400, -186]] as const)('from any floor in %s it leads to mission 19 in Red Door: %f, %f, %f', async (_, x, y, z) => {
  const goal = { x: 170.1, y: 192.1, z: 61.7 }, r = await follows({ x, y, z }, goal); expect(gap(r.at, goal), JSON.stringify(r)).toBeLessThan(3.1);
}, 60_000);
// (mission 15, 25 December 2026: he stood in the village wheel's basket, which had brought him down, and it took him up again)
it('leads out of a lift that has brought him and goes no further, before anything else', async () => {
  const at = spot('village-wheel', 'lift'), out = { x: -176.9, y: 333.5, z: -91 }, lift = { wayOut: null, stepOut: out as { x: number; y: number; z: number } | null }, hero = { pos: { x: -174, y: 333.5, z: -90.6 }, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at }]);
  for (const id of nav.loaded) nav.drop(id); const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos)); const run = (await part.begin({ game: { hero, rides: { rides: [lift] } }, mmo, fight: { nav }, visit: { quests: { done: M8 } } } as never))!, looks = (): void => { for (let i = 0; i < 8; i++) { run.tick!(.25); nav.work(1e6); } };
  looks(); expect(mmo.roads[0]!.at).toEqual(out); lift.stepOut = null; looks(); expect(gap(mmo.roads[0]!.at, out)).toBeGreaterThan(1); run.end!();
}, 60_000);
