// A district may cut rooms into the city's rock (`rooms` on its card): they are air, one walks into them from the street, and nothing else changes.
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { GridNav } from '../../src/foes/nav';
import type { Tri } from '../../src/page/land';
import type { Packed } from '../../src/page/city-file';
import { RockLand, type Rock, type Room } from '../../src/page/rock';
import type { Card } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';

/** a straight cliff, 30 m high, over a street at y 40; and in it a passage, a hall behind it and a room behind that */
const foot = Array.from({ length: 141 }, (_, i) => [-18, i - 70] as const), far = Array.from({ length: 21 }, (_, i) => [130, 70 - 7 * i] as const);
const rock: Rock = {
  floor: 40, lean: 0.09, banks: [{ foot, tops: [70], lips: foot.map(() => [3]) }, { foot: far, tops: [60], lips: far.map(() => [3]) }],
  river: { line: [[90, -80], [90, -70]], half: 1, bed: 35, north: -60 }, gorge: { line: [[90, 60], [90, 80]], half: 1, bed: 25, south: 60, stair: { wide: 1, long: 6, from: 1, to: 5 } }, shaft: { x: 90, z: 0, r: 1, bed: 12 },
};
const ROOMS: readonly Room[] = [{ c: [-29.3, 43, 0], half: [6.8, 3, 6.7], yaw: 0 }, { c: [-39, 42, 1.6], half: [3.4, 2, 3.4], yaw: 0 }, { c: [-20.2, 41.2, 1.6], half: [2.8, 1.2, 0.7], yaw: 0 }];
const file = (rooms?: Room[]): Packed => ({ city: { city: 'made up', counts: { pieces: 0 }, pieces: [], land: { step: 2, n: 0, heights: [], rock, ...(rooms ? { rooms } : {}) } }, drawn: { city: 'made up', counts: { rows: 0, bars: 0 }, rows: [], bars: [] } }) as unknown as Packed;
const card = (rooms?: readonly Room[]): Card => ({ id: 'made-up', number: 0, name: '', box: { min: { x: -60, y: 0, z: -60 }, max: { x: 60, y: 99, z: 60 } }, spots: {}, ...(rooms ? { rooms } : {}) });
const roomsOf = (f: Packed): readonly Room[] | undefined => (f.city.land as { rooms?: Room[] }).rooms;
const solid = async (rooms: readonly Room[]): Promise<Physics> => { const all: Tri[] = []; new RockLand(rock, rooms, 48).mesh((t) => all.push(t)); const p = await Physics.create(); p.addStatic([], { verts: all.flat(2), idx: all.flatMap((_, i) => [i * 3, i * 3 + 1, i * 3 + 2]) }); p.refreshQueries(); return p; };

it('puts them beside the rooms the city has, and leaves a city without them exactly as it was', () => {
  const had: Room = { c: [0, 50, 40], half: [2, 2, 2], yaw: 10 }, f = file([had]); undress(f, [card(ROOMS)]); expect(roomsOf(f)).toEqual([had, ...ROOMS]);
  const plain = file([had]), none = file(); undress(plain, [card()]); undress(none, [card()]); expect(roomsOf(plain)).toEqual([had]); expect(none).toEqual((() => { const q = file(); (q.city.land as { water?: unknown }).water = undefined; return q; })());
});
it('is air where a room is, and rock beside it', async () => {
  const p = await solid(ROOMS), high = (x: number, z: number): number | null => { const hit = p.cast(x, 41.5, z, 0, -1, 0, 4); return hit ? 41.5 - hit.t : null; };
  // (a floor under one, and a wall where the room ends)
  for (const [x, z] of [[-29.3, 0], [-24, -6], [-39, 1.6], [-20.2, 1.6]] as const) expect(high(x, z), `${x}, ${z}`).toBeCloseTo(40, 1);
  const wall = (dx: number, dz: number): number => p.cast(-29.3, 41.5, -3, dx, 0, dz, 30)?.t ?? 99; expect(wall(-1, 0)).toBeCloseTo(6.8, 1); expect(wall(0, -1)).toBeCloseTo(3.7, 1); expect(p.cast(-10, 41.5, -3, -1, 0, 0, 30)?.t ?? 99).toBeLessThan(9); p.world.free();
  const whole = await solid([]); expect(whole.cast(-10, 41.5, 1.6, -1, 0, 0, 40)?.t ?? 99, 'without them there is no way in').toBeLessThan(9); whole.world.free();
});
it('is walked into: from the street through the passage and the hall to the last room', async () => {
  const at = { min: { x: -44, y: 39, z: -9 }, max: { x: -10, y: 42.4, z: 9 } }, p = await solid(ROOMS), nav = new GridNav(p, at), street = nav.nearest({ x: -13, y: 40, z: 1.6 }, 1)!, last = nav.nearest({ x: -39, y: 40, z: 1.6 }, 1)!; expect(street).toBeTruthy(); expect(last).toBeTruthy(); expect(nav.nearest({ x: -29.3, y: 40, z: 0 }, 1)).toBeTruthy(); expect(nav.path(street, last)).toBeTruthy(); p.world.free();
  const whole = await solid([]), none = new GridNav(whole, at), n = none.nearest({ x: -39, y: 40, z: 1.6 }, 1); expect(n && none.path(none.nearest({ x: -13, y: 40, z: 1.6 }, 1)!, n)).toBeFalsy(); whole.world.free();
});
