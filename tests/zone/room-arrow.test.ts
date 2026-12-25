// Inside any room of the city the arrow leads to its door first, and the goal says so. (In Tailor Siu's it pointed through the wall at a corner of the street, 24 December 2026)
import { expect, it } from 'vitest';
import { Mmo } from '../../src/mmo/state';
import { TileNav } from '../../src/ways/nav';
import road from '../../src/zone/open/road';
import { roomOf } from '../../src/zone/open/rooms';
import { Inside } from '../../src/zone/stories/inside';
import { comesIn, goesOut, holds, placeIn, type RoomCard } from '../../src/zone/rooms/card';

const all = Object.entries(import.meta.glob<readonly RoomCard[]>('../../src/districts/*/indoors.ts', { eager: true, import: 'indoors' })).flatMap(([path, rooms]) => rooms.map((c) => ({ name: `${path.split('/').at(-2)!}/${c.id}`, c })));
/** what the arrow says to somebody in this room (null: he is outside it) who has to go there */
async function shown(c: RoomCard, goal: { x: number; y: number; z: number }) {
  const hero = { pos: { ...comesIn(c).at }, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'm3', name: 'The Door', kind: 'main', state: 'running', lines: [], at: goal }]); mmo.within = roomOf(c);
  const run = (await road.begin({ game: { hero }, mmo, fight: { nav: new TileNav() }, visit: { quests: { done: () => false } } } as never))!; run.tick!(0.3); return mmo.roads[0] ?? null;
}
it('leads to the door of every room, with the goal of mission 3', async () => {
  const goal = { x: 170.1, y: 192.1, z: 61.7 }; expect(all.length).toBeGreaterThan(100); const bad: string[] = [];
  for (const { name, c } of all) { const r = await shown(c, goal), door = placeIn(c, 0, c.size[1] / 2); if (!r || r.says !== 'Go out first' || !holds(c, r.at) || Math.hypot(r.at.x - door.x, r.at.y - door.y, r.at.z - door.z) > 0.5) bad.push(`${name}: ${JSON.stringify(r)}`); }
  console.log(`${all.length} rooms`); expect(bad).toEqual([]);
}, 60_000);
it('but not when what he looks for is in that very room; and just outside its door it does', async () => {
  for (const { name, c } of all.slice(0, 20)) { expect(await shown(c, placeIn(c, 0, 0)), name).toBeNull(); expect((await shown(c, goesOut(c).at))?.says, name).toBe('Go out first'); }
}, 60_000);
it('in a closed place of a story too, as long as he is in it, if it has a door of its own', async () => {
  const past = (): Promise<void> => new Promise((r) => { setTimeout(r, 0); });
  const mmo = new Mmo(), door = { x: 1, y: 0, z: 2 }, phys = { addStatic: () => ({}), world: { removeRigidBody() {} } }, game = { scene: { children: [] }, light: {}, put() {}, hero: { pos: { x: 0, y: 0, z: 0 } } }, t = { o: { mmo, game, fight: { phys } } } as never, of = { solids: () => [], shows: [], holds: (p: { x: number }) => Math.abs(p.x) < 3, lamp: () => ({ at: door, power: 0, reach: 1 }) }, to = { at: door, facing: 0 };
  const room = new Inside(t, { ...of, door }), other = new Inside(t, { ...of, door: { ...door, x: 2 } }), without = new Inside(t, of); expect(mmo.within).toBeNull();
  room.moves(to); await past(); expect(mmo.within?.door).toEqual(door); expect(mmo.within!.holds({ x: 9, y: 0, z: 0 })).toBe(false); other.moves(to); await past(); expect(mmo.within?.door.x, 'from one straight into another').toBe(2); other.leaves(to); await past(); expect(mmo.within).toBeNull(); without.moves(to); await past(); expect(mmo.within, 'the story itself takes him out of that one').toBeNull(); without.leaves(to);
});
