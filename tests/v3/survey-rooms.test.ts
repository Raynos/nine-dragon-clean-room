import { describe, expect, it } from 'vitest';
import { cutRooms, overlap } from '../../src/zone/city/cut';
import { inCity, makeRoom } from '../../src/zone/rooms/open/room';
import { TERRITORY } from '../../src/districts/ground';
// @ts-expect-error Offline tools use plain JavaScript.
import { flags, columns } from '../../tools/survey/v3/foot.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { field, bit } from '../../tools/survey/v3/volume.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { floors, pair } from '../../tools/survey/v3/rooms/ground.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { occupied, pilots } from '../../tools/survey/v3/rooms/claims.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { bypass } from '../../tools/survey/v3/rooms/deck.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { reverseGraph } from '../../tools/survey/v3/paths.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { indexSites } from '../../tools/survey/v3/rooms/surfaces.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { selection } from '../../tools/survey/v3/rooms/selection.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { blocks, sides } from '../../tools/survey/v3/rooms/walls.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { demand, through } from '../../tools/survey/v3/rooms/existing.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { profiles, mat, footprint, displaces, examine } from '../../tools/survey/v3/rooms/fit.mjs';

type Tile = [number, number, number, number?];
function pack(tiles: Tile[]): Buffer {
  const data = Buffer.alloc(40 * tiles.length);
  tiles.forEach(([x, y, z, mask], i) => {
    data.writeFloatLE(x, i * 40); data.writeFloatLE(y, i * 40 + 4); data.writeFloatLE(z, i * 40 + 8);
    data.writeUInt32LE(mask ?? flags.marked, i * 40 + 12);
  });
  return data;
}
const door = [0, 5, 0] as const;
const front: Tile[] = [.5, 1].flatMap((z) => [-.5, 0, .5].map((x): Tile => [x, 5, z]));
function trial(extra: Tile[] = []) {
  const data = pack([...front, ...extra]), floor = floors(data, data, 20), world = field(20, 10);
  const solids = blocks(), wall = { x: 0, y: 6, z: -2.5, hx: 4, hy: 3, hz: 2.5 };
  solids.put(wall, { source: 'city/wall', cut: true });
  const existing = { solids, overlap, cutRooms, whose: () => null, land: { height: () => 0 } };
  const claims = { conflict: (_b: unknown): string | undefined => undefined };
  const ctx = { world, floor, existing, claims, groundOf: () => 'the-well' };
  const check = () => examine({ foot: door, a: 0, profile: profiles[2], kind: 'cut' }, ctx, (reason: string) => reason);
  return { check, claims, solids, world, wall };
}

describe('district room siting', () => {
  it('rejects a mixed revision and a swapped pair of stacked floors', () => {
    const a = { tier: 'desktop geometry', revision: 'a', game: 'same', floors: { flags, columns, count: 2 }, metres: { bits: bit, side: 20, width: 500 } };
    expect(() => pair(a, { ...a, tier: 'touch geometry', revision: 'b' })).toThrow(/same revision/);
    const deck: Tile[] = [[2, 211, -1], [2, 207.5, -1]];
    expect(() => floors(pack(deck), pack(deck.reverse()))).toThrow(/coordinates/);
    expect(() => pair(a, { ...a, tier: 'touch geometry' })).not.toThrow();
  });
  it('excludes the two West Market points with a route in and no recorded way out', () => {
    const points: Tile[] = [[-168.5, 250.54, 30.5, flags.marked | flags.noReturn], [-168.5, 250.54, 31, flags.marked | flags.noReturn]];
    const f = floors(pack(points), pack(points));
    expect(f.available).toBe(0);
    expect(f.snap(-168.5, 250.54, 31)).toBe(-1);
  });
  it('does not splice the touch closure or a higher balcony into the street', () => {
    const upper = front.map(([x, , z]): Tile => [x, 8, z]);
    const a = pack([...front, ...upper]), b = pack([...front, ...upper]);
    b.writeUInt32LE(flags.marked | flags.head, 12);
    const f = floors(a, b, 20);
    expect(mat(f, door, 0)).toBeUndefined();
    expect(mat(f, [0, 8, 0], 0)).toHaveLength(6);
    expect(f.snap(-.5, 5, .5)).toBe(-1);
  });
  it('keeps a floor below and one on the old roof, including an unmarked one', () => {
    const room = footprint(door, 0, profiles[2]).room;
    for (const y of [3.45, 7.8]) {
      const data = pack([[0, y, -2, 0]]);
      expect(displaces(floors(data, data, 20), room, 0)).toBe(0);
    }
    const low = pack([[0, 2, -2]]);
    expect(displaces(floors(low, low, 20), room, 0)).toBeUndefined();
  });
  it('distinguishes a route through another door and one over the lintel', () => {
    const path = (x: number, y: number) => [{ x, y, z: 1 }, { x, y, z: -.45 }];
    expect(through(path(1.2, 5), door, 0, .9, 2.3)).toBe(false);
    expect(through(path(0, 8), door, 0, .9, 2.3)).toBe(false);
    expect(through(path(0, 5.02).reverse(), door, 0, .9, 2.3)).toBe(true);
  });
  it('does not count a sign, a leaning object or a roof as an upright support', () => {
    const { wall } = trial();
    expect([...sides({ ...wall, hz: .023, hx: 2 })]).toHaveLength(0);
    expect([...sides({ ...wall, rot: { x: .1, y: 0, z: 0, w: .99 } })]).toHaveLength(0);
    expect([...sides({ ...wall, hy: .32 })]).toHaveLength(0);
    expect([...sides(wall)]).toHaveLength(4);
  });
  it('refuses a low beam, a story mark and an existing patrol', () => {
    const low = trial(), script = trial(), walk = trial();
    low.solids.put({ x: 0, y: 6.94, z: 1.3, hx: 2, hy: .08, hz: .12 }, { source: 'beam' });
    expect(low.check()).toBe('blocked entrance');
    script.claims.conflict = () => 'quest/20';
    expect(script.check()).toBe('reserved/quest');
    walk.world.mark([0, 6, -2], bit.person);
    expect(walk.check()).toBe('metre/person');
    expect(trial().check()).toMatchObject({ kind: 'cut', owner: 'the-well', affected: [{ z: -2.5 }] });
  });
  it('clips a rotated footprint against the metre squares and the city boundary', () => {
    const w = field(20, 10), { shell } = footprint(door, Math.PI / 4, profiles[2]);
    w.mark([-2, 6, -2], bit.water);
    expect(occupied(w, shell, Math.PI / 4)).toBe('water');
    expect(occupied(w, { ...shell, x: 9.1 }, Math.PI / 4)).toBe('outside');
  });
  it('matches the actual cut footprint after rotation and the 20 mm threshold', () => {
    for (const { wide, deep, high, hole } of profiles) {
      const made = makeRoom({ id: 'siting test', kind: 'home', wide, deep, high, hole, seed: 34 });
      const expected = inCity([made.cut], door, 37)[0]!, q = footprint(door, 37 * Math.PI / 180, { wide, deep, high }).room;
      expect(q.x).toBeCloseTo(expected.x); expect(q.z).toBeCloseTo(expected.z);
      expect(q.hx).toBeCloseTo(expected.hx); expect(q.hz).toBeCloseTo(expected.hz);
      expect(q.y + q.hy).toBeCloseTo(expected.y + expected.hy);
      expect(q.y - q.hy).toBeCloseTo(5.02);
    }
  });
  it('accounts for the four additional upper sets without counting story pockets', () => {
    const targets = demand(TERRITORY);
    expect(Object.keys(targets)).toHaveLength(24);
    expect(targets['hatless-street']).toBeUndefined();
    expect(targets['white-wards']).toEqual({ rooms: 80, route: 20, fight: 14, trade: 16, home: 18, secret: 12 });
    expect(Object.keys(targets).reduce((s, k) => s + targets[k].rooms, 0)).toBe(1120);
  });
  it('preserves both directions around a new deck room, including earlier additions', () => {
    const square = [[-1, 5, 0], [0, 5, 0], [1, 5, 0], [0, 5, 1]];
    const graph = (last: number[]) => reverseGraph(square, (i: number) => [[1, 3], [0, 2], [1, 3], last][i]);
    const room = footprint(door, 0, profiles[2]).room;
    expect(bypass(graph([2]), [1], new Set(), room)).toBe(false);
    expect(bypass(graph([0, 2]), [1], new Set([3]), room)).toBe(false);
    expect(bypass(graph([0, 2]), [1], new Set(), room)).toBe(true);
  });
  it('catches thin painted cloth across an upper doorway even with no body', () => {
    const test = trial().check();
    const high = { ...test, ...footprint([0, 412, 0], 0, profiles[2]) };
    const index = indexSites([high]);
    index.test([-2, 413, .4, 2, 413, .4, 0, 415, .4], 0, { id: 'four-towers', layer: 'cloth' }, 18, 'touch');
    expect(index.probes[0].fault).toMatchObject({ tier: 'touch', part: 'approach', face: 18 });
  });
  it('allows removal only of triangles actually inside the measured host', () => {
    const index = indexSites([trial().check()]), wall = { id: 'city', layer: 'wall' };
    index.test([-2, 6, 0, 2, 6, 0, 0, 7, 0], 0, wall, 1, 'desktop');
    expect(index.probes[0].fault).toBeUndefined();
    index.test([-5, 6, 0, 2, 6, -.15, 0, 7, -.2], 0, wall, 2, 'desktop');
    expect(index.probes[0].fault).toMatchObject({ part: 'room', face: 2 });
  });
  it('rejects a second selection sharing the first opening', () => {
    const q = trial().check(), all = selection({ overlap, cutRooms });
    expect(all.take(q, 'trade')).toBe(true);
    expect(all.take({ ...q }, 'home')).toBe(false);
    expect(all.rows).toHaveLength(1);
  });
  it('reserves the lower web and eastern switch as well as the two operating landings', () => {
    expect(pilots['bowl-web'].min.y).toBeLessThanOrEqual(199.4);
    expect(pilots['bowl-web'].max.z).toBeGreaterThanOrEqual(15.2);
    expect(pilots['meal-rail'].max.z).toBeGreaterThanOrEqual(8.65);
    expect(pilots['engine-watch'].max.y).toBeGreaterThanOrEqual(496);
  });
});
