import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Ways } from '../../src/game/way';
import { districtOf, known, nameOf, pointOf, standOn } from '../../src/game/where';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { Build } from '../../src/places/build';
import type { PlaceDef } from '../../src/places/types';

/** a square with a street out of its north side, and a tower's yard at the far end of it, round a bend */
const square: PlaceDef = {
  id: 'dragon-gate-square', name: 'Square', zh: '場', box: { min: [-30, 96, -30], max: [30, 130, 30] },
  build: () => { const b = new Build(); b.box('floor', [-30, 30], [98, 100], [-30, 30]); return b; },
  spawn: { at: [0, 100, 20], yaw: 0 }, spots: { 'dragon-gate-square:heart': [0, 100, 0] }, roads: [],
  courts: [{ id: 'dragon-gate-square/square', name: 'The Square', y: 100, poly: [[-30, -30], [30, -30], [30, 30], [-30, 30]] }],
};
const station: PlaceDef = {
  id: 'through-tower-station', name: 'Station', zh: '站', box: { min: [-10, 96, -130], max: [80, 130, -30] },
  build: () => { const b = new Build(); b.box('floor', [-5, 5], [98, 100], [-130, -30]); b.box('floor', [5, 80], [98, 100], [-130, -110]); b.box('wall', [5, 6], [100, 110], [-110, -30]); return b; },
  spawn: { at: [60, 100, -120], yaw: 0 }, spots: { 'through-tower-station:toll-yard': [70, 100, -120] },
  roads: [{ id: 'through-tower-station/train-street', name: 'Train Street', wide: 10, path: [[0, 100, -30], [0, 100, -120], [70, 100, -120]] }], courts: [],
};
let nav: FlatNav;
beforeAll(async () => { const c = new HandCity([square, station]); nav = new FlatNav(await bakeGround(c)); standOn(c); }, 180_000);
afterAll(() => standOn(null));

describe('the story on hand-built ground', () => {
  it('knows its places by the part they play, and no others', () => {
    expect(pointOf('through-tower-station:toll-yard')).toEqual({ x: 70, y: 100, z: -120 });
    expect(pointOf('through-tower-station/train-street@0')).toEqual({ x: 0, y: 100, z: -30 });
    expect([known('west-market:heart'), nameOf('through-tower-station/train-street@0.4'), districtOf('through-tower-station:toll-yard')]).toEqual([false, 'Train Street', 'through-tower-station']);
  });
  it('leads along the street, from the square to the yard', () => {
    const ways = new Ways(), goal = pointOf('through-tower-station:toll-yard');
    let at = { x: 8, y: 100, z: 15 }, walked = 0;
    for (let n = 0; n < 60 && Math.hypot(at.x - goal.x, at.z - goal.z) > 3; n++) {
      const to = ways.to(at, goal, nav).at;
      expect(nav.path(at, to), JSON.stringify([at, to])).not.toBeNull();
      walked += Math.hypot(to.x - at.x, to.z - at.z);
      at = nav.nearest(to, 2)!;
    }
    expect(Math.hypot(at.x - goal.x, at.z - goal.z)).toBeLessThan(3);
    expect(walked).toBeLessThan(235);
  });
});
