// Whenever the hint on the screen says hook, jump or glide, and as long as he flies or climbs in a beat, the arrow shows what is meant, and never the floor below. (25 December 2026: under the umbrella in mission 5
// it led him on to the next roof and back into the hole, time and again; in mission 6 it sent him down from the scaffold the hook had brought him to.) Over the missions' own beats: every hint of that kind has a goal.
import { expect, it } from 'vitest';
import { Mmo } from '../../src/mmo/state';
import { meant } from '../../src/zone/city/meant';
import part from '../../src/zone/open/road';
import { Wide, WIDE } from '../../src/ways/wide';
import { all, gap, nav, ways } from './follows';

type P = { x: number; y: number; z: number };
const points = async (pos: P, goal: P, o: { st?: string; asks?: string; played?: boolean }): Promise<P | null> => {
  for (const id of ways.ids) all.gates(id, ways.gates(id)); const hero = { pos: { ...pos }, grounded: !o.st, st: o.st ?? 'move' }, mmo = new Mmo(); mmo.log('test', [{ id: 'm5', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
  const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos)); const run = (await part.begin({ game: { hero }, mmo, fight: { nav: { far: nav, trips: all.trips } }, visit: { quests: { done: () => false } }, played: o.played ?? true, asks: o.asks ?? null } as never))!; for (let i = 0; i < 90; i++) run.tick!(1 / 60); return mmo.roads[0]?.at ?? null;
};
/** the scaffold in mission 6, and the next pole over it; in the air beside the hole of mission 5, and the terrace */ const STANDS = { x: 167.2, y: 208.8, z: 48.3 }, POLE = { x: 161.7, y: 218.6, z: 44.4 }, FLIES = { x: 80, y: 256, z: -80 }, HOME = { x: 166.8, y: 192, z: 51.6 };

it('shows the pole over him while the hint says hook, and without a hint the way on foot as before', async () => {
  expect(await points(STANDS, POLE, { asks: 'grapple' })).toEqual(POLE); const foot = await points(STANDS, POLE, {}); expect(foot && foot.y < STANDS.y - 5, JSON.stringify(foot)).toBe(true);
}, 60_000);
it('shows him where he flies to under the umbrella, but only in a beat', async () => { expect(await points(FLIES, HOME, { st: 'glide' })).toEqual(HOME); expect(await points(FLIES, HOME, { st: 'glide', played: false })).not.toEqual(HOME); }, 60_000);
it('means what is over him while he climbs, and not a goal far off or below', () => {
  const pos = { x: 0, y: 10, z: 0 }; expect(meant(null, { pos, st: 'climb' }, { x: 3, y: 30, z: 2 })).toBe(true); expect(meant(null, { pos, st: 'climb' }, { x: 3, y: 2, z: 2 })).toBe(false); expect(meant(null, { pos, st: 'hang' }, { x: 80, y: 30, z: 2 })).toBe(false);
  expect(meant('jump', { pos, st: 'move' }, { x: 0, y: 0, z: 40 })).toBe(true); expect(meant('jump', { pos, st: 'move' }, { x: 0, y: 0, z: 400 })).toBe(false); for (const k of ['interact', 'walk', 'attack', null]) expect(meant(k, { pos, st: 'move' }, { x: 0, y: 12, z: 4 }), String(k)).toBe(false);
});
/** on rails or in a film: he can't go wrong there */ const LED = ['m9/ride.ts'];
it('and in every mission a beat with such a hint says where he has to go', () => {
  const files = Object.entries(import.meta.glob<string>('../../src/one/**/*.ts', { query: '?raw', import: 'default', eager: true })).filter(([, s]) => /press: '(jump|grapple)'/.test(s)); expect(files.length).toBeGreaterThan(9);
  for (const [f, s] of files) if (!LED.some((l) => f.endsWith(l))) expect(/\bto\(\)|\bto: |, to,/.test(s), f).toBe(true);
});
it('the way on foot is still there: the terrace has one', () => { expect(gap(all.nearest(HOME, 2)!, HOME)).toBeLessThan(2); });
