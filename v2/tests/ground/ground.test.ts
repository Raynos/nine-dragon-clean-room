import { beforeAll, describe, expect, it } from 'vitest';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav, pack, unpack } from '../../src/ground/flat-nav';
import { Build } from '../../src/places/build';
import type { PlaceDef } from '../../src/places/types';

/** a yard with a stair to a deck, a wall with a gap, and a sealed yard nobody can reach */
const yard: PlaceDef = {
  id: 'yard', name: 'Yard', zh: '院', box: { min: [-20, 96, -20], max: [40, 112, 20] },
  build: () => {
    const b = new Build();
    b.box('floor', [-20, 40], [98, 100], [-20, 20]);
    b.box('wall', [20, 21], [100, 110], [-20, 20]);
    b.box('wall', [0, 1], [100, 104], [-20, 10]);
    b.box('slab', [-18, -10], [103.5, 104], [-18, -10]);
    b.stair('x', -2, -10, 100, 104, [-16, -13], { rails: 'none' });
    return b;
  },
  spawn: { at: [-10, 100, 15], yaw: 0 }, spots: { 'yard:deck': [-14, 104, -14], 'yard:far': [15, 100, -15] }, roads: [], courts: [],
};
let city: HandCity, nav: FlatNav;
beforeAll(async () => { city = new HandCity([yard]); nav = new FlatNav(unpack(pack(await bakeGround(city)))); }, 180_000);

describe('the ground of a hand-built city', () => {
  it('finds the way round a wall and up a stair', () => {
    const way = nav.path(city.geo.spawn, city.spot('yard:far'))!;
    expect(way.at(-1)!.x).toBeCloseTo(15, 0);
    // round the wall's free end, with room for the body
    expect(way.length).toBeGreaterThan(1);
    for (const w of way) expect(w.x > -0.3 && w.x < 1.3 && w.z < 10.2, JSON.stringify(w)).toBe(false);
    for (let i = 0, a = city.geo.spawn; i < way.length; a = way[i++]) for (let t = 0; t <= 1; t += 0.02) { const x = a.x + (way[i].x - a.x) * t, z = a.z + (way[i].z - a.z) * t; expect(x > 0 && x < 1 && z < 10, `${x}, ${z}`).toBe(false); }
    expect(nav.path(city.geo.spawn, city.spot('yard:deck'))!.at(-1)!.y).toBeCloseTo(104, 1);
  });
  it('sees straight across open floor and not through a wall', () => {
    expect(nav.lineClear({ x: -10, y: 100, z: 15 }, { x: 15, y: 100, z: 15 })).toBe(true);
    expect(nav.lineClear({ x: -8, y: 100, z: 0 }, { x: 15, y: 100, z: 0 })).toBe(false);
  });
  it('steps off a deck, and marks the drop', () => {
    const way = nav.path({ x: -14, y: 104, z: -11 }, { x: -14, y: 100, z: -5 })!;
    expect(way.at(-1)!.y).toBeCloseTo(100, 1);
    expect(way.some((w) => w.drop)).toBe(true);
  });
  it('leaves out ground nobody can get to', () => { expect(nav.nearest({ x: 30, y: 100, z: 0 }, 5)).toBeNull(); });
  it('says which District a point is in, and refuses a place nobody can stand', async () => {
    expect(city.at({ x: 0, y: 101, z: 0 })!.id).toBe('yard');
    expect(city.at({ x: 400, y: 101, z: 0 })).toBeNull();
    await expect(bakeGround(new HandCity([{ ...yard, spots: { 'yard:wall': [8, 102, 0] } }]))).rejects.toThrow(/nobody can stand/);
  });
});
