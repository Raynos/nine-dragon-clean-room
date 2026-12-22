// Rooms come in near him and go behind him, and he walks in from the street and up the stairs without a stop.
import RAPIER from '@dimforge/rapier3d-compat';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Place } from '../../src/core/place';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { Bot } from '../bot';
import { Physics } from '../../src/core/physics';
import { FAR, NEAR, RoomStream, type RoomStorey } from '../../src/core/rooms';
import { walkRooms } from '../../src/plan/rooms/walk';
import { Cells } from '../../src/page/cells';
import { grounds, housePlan, layHouses } from '../../src/page/grounds/rooms';

const ground = grounds[0];
it('every room of the test houses can be walked to from the lane', async () => {
  const { graph, laid } = layHouses(), one = laid.filter((l) => l.sheet.in === 'house 2n'), w = await walkRooms(housePlan(), graph, one);
  expect(w.faults.map((f) => `${f.sheet}: ${f.why}`)).toEqual([]); expect(w.reached).toBe(w.spaces);
}, 120_000);

it('a storey comes in by itself, its plain block goes, and all is as before when he has left', async () => {
  const built = await ground.make(), cells = new Cells(built), phys = await Physics.create(); for (const id of cells.ids) phys.addCell(id, cells.solid(id));
  const log: string[] = [], bodies = phys.world.bodies.len(), colliders = phys.world.colliders.len();
  const s = new RoomStream(phys, built.rooms!, { add: (r) => log.push(`+${r.id}`), remove: (r) => log.push(`-${r.id}`) });
  const hit = (x: number, y: number, z: number) => { phys.refreshQueries(); return !!phys.world.intersectionWithShape({ x, y, z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(.1)); };
  // the middle of a room on the ground: solid block from afar, air when he is near
  expect(hit(-5, 201.8, -8)).toBe(true);
  let most = 0; for (let x = -68; x <= -5; x += .2) { const n = log.length; s.tick({ x, y: 200, z: 0 }); phys.step(); most = Math.max(most, log.length - n); }
  expect(most).toBeLessThanOrEqual(2); expect(hit(-5, 201.8, -8)).toBe(false); expect(s.loaded.length).toBeGreaterThan(8); expect(s.loaded.every((id) => built.rooms!.some((r) => r.id === id))).toBe(true);
  for (let n = 0; n < 200; n++) s.tick({ x: -5, y: 200 + 3000, z: 0 }); phys.step();
  expect(s.loaded).toEqual([]); expect(hit(-5, 201.8, -8)).toBe(true); expect(phys.world.bodies.len()).toBe(bodies); expect(phys.world.colliders.len()).toBe(colliders);
});

it('he walks in from the lane, up the stairs to a back room on the top storey and out again, and nothing ever waits', async () => {
  const built = await ground.make(), cells = new Cells(built), place = new Place(await Physics.create()); for (const id of cells.ids) place.addCell(id, cells.solid(id)); place.phys.step(); place.phys.refreshQueries();
  const f = readFileSync('pages/walk/ways/houses.ways'), ways = new Ways(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer), nav = new TileNav(); for (const id of ways.ids) nav.put(id, ways.tile(id)!);
  const s = new RoomStream(place.phys, built.rooms!), lane = { x: 0, y: 200, z: 0 }, top = { x: 4, y: 200 + 7 * 3.6, z: -19 }, bot = new Bot(place, { ...lane, y: 200.05 }); let late = 0; for (let n = 0; n < 40; n++) s.tick(bot.hero.pos);
  for (const [from, to] of [[lane, top], [top, lane]]) {
    const way = nav.path(from, to, Infinity)!; expect(way).not.toBeNull(); let i = 0;
    const there = bot.run(90, () => {
      const h = bot.hero.pos, p = way[i], dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz); if (s.tick(h)) late++;
      if (d < .4 && Math.abs(p.y - h.y) < 1) { if (i === way.length - 1) return true; i++; } bot.stick(dx / (d || 1), dz / (d || 1)); return false;
    });
    expect(there, `stuck at ${JSON.stringify(bot.hero.pos)} on the way to ${JSON.stringify(way[i])}, point ${i} of ${way.length}`).toBe(true);
  }
  expect(late).toBe(0);
}, 60_000);

it('a jump right into a room has it there at once, and says so', async () => {
  const built = await ground.make(), phys = await Physics.create(), s = new RoomStream(phys, built.rooms!), at = built.stations.find((q) => q.id === 'room')!.at;
  expect(s.tick(at)).toBe(true); expect(s.tick(at)).toBe(false); expect(s.loaded).toContain('house 2n/4');
});

it('a house that is gone stays gone: rooms, blocks and picture, also when its cell comes in again', async () => {
  const built = await ground.make(), cells = new Cells(built), phys = await Physics.create(); for (const id of cells.ids) phys.addCell(id, cells.solid(id));
  const s = new RoomStream(phys, built.rooms!), touched = [...cells.holding('of', 'house 2n')], before = cells.make(touched[0], (b) => phys.absent(b)).mesh.idx.length; for (let n = 0; n < 30; n++) s.tick({ x: 0, y: 200, z: 0 });
  phys.removeBuilding('house 2n'); s.removeBuilding('house 2n');
  const left = phys.world.colliders.len(); for (const id of cells.ids) phys.removeCell(id); for (const id of cells.ids) phys.addCell(id, cells.solid(id)); for (let n = 0; n < 30; n++) s.tick({ x: 0, y: 200, z: 0 });
  expect(phys.world.colliders.len()).toBe(left); expect(s.loaded.some((id) => id.startsWith('house 2n/'))).toBe(false); expect(cells.make(touched[0], (b) => phys.absent(b)).mesh.idx.length).toBeLessThan(before);
});

it('and stands again when it is put back: blocks, hook points and floors', async () => {
  const built = await ground.make(), cells = new Cells({ ...built, geo: { ...built.geo, anchors: [{ id: 'a', of: 'house 2n', x: 0, y: 210, z: -4, land: { x: 0, y: 200, z: 0 } }] } }), place = new Place(await Physics.create()), all = () => cells.ids.map((id) => [id, cells.solid(id)] as [typeof id, ReturnType<typeof cells.solid>]);
  for (const id of cells.ids) place.addCell(id, cells.solid(id)); const before = place.phys.world.colliders.len(), at = { x: 0, y: 208, z: -4 };
  place.removeBuilding('house 2n'); expect(place.phys.world.colliders.len()).toBeLessThan(before); expect(place.anchors.near(at, 5)).toHaveLength(0);
  place.restoreBuilding('house 2n', all()); expect(place.phys.world.colliders.len()).toBe(before); expect(place.anchors.near(at, 5)).toHaveLength(1); place.restoreBuilding('house 2n', all()); expect(place.phys.world.colliders.len()).toBe(before);
});

it('in at 30 m and out at 60, so that nothing flickers on the line', () => {
  expect(FAR).toBe(2 * NEAR);
  const r: RoomStorey = { id: 'a/0', of: 'a', boxes: [], min: { x: 0, y: 0, z: 0 }, max: { x: 5, y: 3, z: 5 } }; let turns = 0;
  const phys = { addStatic: () => ({}), openRoom: () => {}, world: { removeRigidBody: () => {} } } as unknown as Physics, s = new RoomStream(phys, [r], { add: () => { turns++; }, remove: () => { turns++; } });
  for (let n = 0; n < 200; n++) s.tick({ x: -30 + (n % 2 ? .5 : -.5), y: 0, z: 2 }); expect(turns).toBe(1); s.tick({ x: -61, y: 0, z: 2 }); expect(turns).toBe(2);
});
