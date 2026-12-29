import { expect, test } from 'vitest';
import { TERRITORY as banks } from '../../src/districts/ground';
import { CARDS as cards } from '../../src/zone/city/district';
import { groundOf } from '../../src/zone/city/territory';
import { M } from '../../src/metrics';
// @ts-expect-error Offline city tools are JavaScript.
import { boundaries, share, routes } from '../../tools/survey/v3/coverage.mjs';
// @ts-expect-error Offline city tools are JavaScript.
import { bodySpace, channels } from '../../tools/survey/v3/body-space.mjs';
// @ts-expect-error Offline city tools are JavaScript.
import { field, classify } from '../../tools/survey/v3/volume.mjs';

const box = (x: number, hx: number) => ({ min: { x, y: 0, z: -4 }, max: { x: hx, y: 8, z: 4 } });
test('the open side of every administrative boundary agrees with the game at all 8 corners', () => {
  const b = boundaries({ banks, cards });
  for (const { min, max } of b.boxes) for (const x of [min.x, max.x]) for (const y of [min.y, max.y])
    for (const z of [min.z, max.z]) expect(b.territory([x, y, z]) || null).toBe(groundOf({ x, y, z }));
});

test('share a cut metre in proportion and never double count a street where two doors overlap', () => {
  const world = field(8, 4);
  classify(world);
  const b = boundaries({ banks: { north: [box(-4, -.5)], east: [box(-.5, 4)] },
    cards: [{ id: 'north', box: box(-2, 1) }, { id: 'porch', partOf: 'north', box: box(-1, 2) }] });
  const free = new Uint8Array(512), full = new Uint8Array(512).fill(1);
  const { totals, byDistrict } = share(world, b, free, full, free);
  expect(totals.district.open).toBe(512);
  expect(totals.street.connected).toBe(256);
  expect(totals.inStreet.m3).toBe(256);
  expect(byDistrict.north.connected).toBe(224);
  expect(byDistrict.east.connected).toBe(288);
});

test('a wall thinner than a metre blocks the player between its faces but a camera veil does not', () => {
  const w = field(8, 4), a = bodySpace(w, M);
  const wall = { x: .23, y: 4, z: 0, hx: .035, hy: 4, hz: 6 };
  a.put(wall, 'veil', true);
  expect(a.blocked[w.at(.5, 2, .5)]).toBe(0);
  a.put(wall, 'wall', false);
  expect(a.blocked[w.at(.5, 2, .5)]).toBe(1);
  const feet = new Uint8Array(512);
  feet[w.at(-2.5, 1.5, .5)] = 1;
  const { walk, glide } = channels(8, a.blocked, feet, M);
  expect(walk[w.at(-.5, 7.5, .5)]).toBe(1);
  expect(glide[w.at(-.5, 7.5, .5)]).toBe(0);
  expect(walk[w.at(2, 4, .5)]).toBe(0);
});

test('a hook landing adds its island once and an isolated floor remains unclaimed', () => {
  const points = [[0, 1, 0], [1, 1, 0], [2, 2, 0], [3, 2, 0], [3.5, 2, 0]];
  const graph = { points, snap: ({ x }: { x: number }) => x, from: [0,1,1,2,3,3], outgoing: [1,3,2],
    to: [0,0,1,2,3,3], incoming: [0,3,2] };
  const b = boundaries({ banks: { room: [box(-4, 2)] }, cards: [{ id: 'room', box: box(-4, .5) }] });
  const h = { before: true, after: true, land: points[2] };
  const { floors, gaps } = routes(graph, [{ p: { x: 0, y: 1, z: 0 } }],
    { hooks: [h], climbs: [{ points: [points[2]] }] }, b, field(8, 4));
  expect(floors.totals.foot.n).toBe(2);
  expect(floors.totals.return.n).toBe(1);
  expect(floors.totals.union.n).toBe(4);
  expect(floors.totals.union.territory).toBe(2);
  expect(gaps).toHaveLength(3);
});
