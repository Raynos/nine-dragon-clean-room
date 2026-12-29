import { expect, test } from 'vitest';
import { rooms as wire } from '../../src/districts/fine-wire/site';
import { rooms as loop } from '../../src/districts/loop-steps/site';
import { rooms as signal } from '../../src/districts/signal-stair/site';
import { clippedHouses } from '../../src/districts/station-road/bake';
import type { Piece } from '../../src/look/towers/clothe';
import { pack } from '../../src/look/towers/mesh';
import { overlap } from '../../src/zone/city/cut';
import { ROOMS } from '../../src/zone/city/cuts-now';
import { atSite } from '../../src/zone/rooms/street/plan';
import { housesOf, inHouse, withHouses } from '../../tools/zone/baked-houses';

test('no packed tower drawn by the page closes a room made by the city', () => {
  const clashes: string[] = [];
  for (const name of withHouses()) for (const [i, b] of housesOf(name).entries()) {
    const radius = b.hx + b.hz;
    for (const { id, box } of ROOMS) {
      if (Math.abs(b.y - box.y) >= b.hy + box.hy ||
        Math.hypot(b.x - box.x, b.z - box.z) >= radius + box.hx + box.hz) continue;
      if (overlap(b, box)) clashes.push(name + '/' + i + ' covers ' + id);
    }
  }
  expect(clashes).toEqual([]);
});

test.each([['stair-to-red-door', loop], ['station-road-north', signal.slice(2)],
  ['gold-street', [wire.find(q => q.id === 'fine-wire-flux')!]]] as const)(
  '%s clears both faces of each opening without losing the storey above', (name, rooms) => {
    const houses = housesOf(name);
    for (const q of rooms) {
      for (const x of [-.59, 0, .59]) for (const y of [.36, 1.53, 2.1]) {
        for (const z of [.27, .04, -.04, -.16, -.32, -.79, -1.76, -2.96])
          expect(inHouse(houses, ...atSite(q, x, y, z)), q.id).toBe(false);
      }
      expect(inHouse(houses, ...atSite(q, 0, 3.1, -.46)), q.id).toBe(true);
    }
  });

test('a tower keeps its painted return, neighbours and packing scale after its widest sleeve is cut', () => {
  const q = loop[1]!;
  const centre = (depth: number, up: number, side = 0) => {
    const [x, y, z] = atSite(q, side, up, depth);
    return { x, y, z, yaw: -q.turn * Math.PI / 180 };
  };
  const coat: Piece = { ...centre(-.09, 1.6), hx: 1.856, hy: 1.6, hz: .09 };
  const room: Piece = { ...centre(-2.86, 9.2415), hx: 1.966, hy: 9.2415, hz: 2.68 };
  const nearby: Piece = { ...centre(-.43, 2.17, 6.98), hx: .68, hy: .62, hz: .41 };
  const original = [coat, room, nearby], changed = clippedHouses(original);
  const asBox = (p: Piece) => ({ ...p, rot: { x: 0, y: -Math.sin(p.yaw! / 2), z: 0, w: Math.cos(p.yaw! / 2) } });
  const cut = ROOMS.find(row => row.id === q.id)!;
  expect(original.map(p => overlap(asBox(p), cut.box))).toEqual([true, true, false]);
  expect(clippedHouses(original, [])).toEqual(original);
  expect(changed.length).toBeGreaterThan(original.length);
  expect(changed.some(p => overlap(asBox(p), cut.box))).toBe(false);
  expect(changed[2]).toEqual(nearby);
  const line = [q.foot];
  const old = pack(original, line), now = pack(changed, line, [], 3500, original);
  expect(pack(original, line, [], 3500, original)).toEqual(old);
  expect(pack(changed, line)[0].wide).toBeLessThan(old[0].wide);
  expect(now[0].wide).toBe(old[0].wide);
});
