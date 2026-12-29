import { partner } from '../../src/zone/sparring/partners';
import { houses } from '../../src/districts/receiving-floors/homes';
import { expect, test } from 'vitest';
import { rooms, work, levels, floor, opens, OUTER, INNER } from '../../src/districts/receiving-floors/plan';
import { atSite, depthOf, WALL } from '../../src/zone/rooms/street/plan';
import { TOWER, Y } from '../../src/districts/new-tower/plan';
import { cleared } from '../../src/one/m18/city';

test('the receiving floors stay below the story, around an open well and inside the original spiral', () => {
  expect(opens).toBe('m18');
  expect(levels).toHaveLength(6);
  expect(levels[0]).toBe(Y);
  expect(cleared('well').min.y - floor(6)).toBeGreaterThan(5.5);
  expect(OUTER / Math.cos(Math.PI / 8)).toBeLessThan(20);
  expect(INNER).toBe(10);
  expect(new Set(rooms.map(q => q.id)).size).toBe(70);
  expect(Object.fromEntries(['fight', 'home', 'route', 'secret', 'trade'].map(key =>
    [key, rooms.filter(q => q.purpose === key).length]))).toEqual({ fight: 14, home: 18, route: 20, secret: 10, trade: 8 });
  for (const [i, q] of rooms.entries()) {
    const p = work[i]!;
    expect(levels).toContain(q.foot[1]);
    expect(!!p.back).toBe(q.purpose === 'route');
    for (const side of [-1, 1]) for (const z of [0, -depthOf(q)]) {
      const [x, y, w] = atSite(q, side * (q.wide / 2 + WALL), q.high + WALL, z);
      expect(Math.hypot(x - TOWER.x, w - TOWER.z)).toBeLessThan(OUTER);
      expect(y).toBeLessThan(floor(6));
    }
    for (const { x, z } of [p.door, p.at, ...(p.back ? [p.back] : [])]) {
      const r = Math.hypot(x - TOWER.x, z - TOWER.z);
      expect(r).toBeGreaterThan(INNER + .75);
      expect(r).toBeLessThan(OUTER - .65);
    }
  }
});
test('the eighteen flats each have a different fit-out without inhabitants or working lamps', () => {
  const keys = new Set<string>();
  expect(houses()).toHaveLength(70);
  for (const [i, h] of houses().entries()) {
    expect(h.people).toHaveLength(0);
    if (h.site.purpose === 'home') {
      expect(h.made.lamps).toHaveLength(0);
      expect(h.made.pieces).toHaveLength(2);
      keys.add(h.made.pieces.map(q => q.it.name).join(' / '));
    }
    if (h.site.purpose === 'home' || h.site.purpose === 'trade')
      expect(h.inside?.at, h.site.id).toEqual(work[i]!.at);
  }
  expect(keys.size).toBe(18);
});
test('each empty mat has its own invited teacher and response', () => {
  const guests = work.filter(q => q.purpose === 'fight').map(q => partner(q.id));
  expect(new Set(guests.map(q => q.hello)).size).toBe(14);
  expect(new Set(guests.map(q => q.reply)).size).toBe(14);
  expect(new Set(guests.map(q => q.name)).size).toBe(14);
});
