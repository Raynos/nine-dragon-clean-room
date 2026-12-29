import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { approaches } from '../../src/districts/linen-walk/landings';
import { shapes } from '../../src/districts/linen-walk/shapes';
import { CARDS, nearest, whose, type Card, type Interior } from '../../src/zone/city/district';
import { named } from '../../src/zone/city/territory';

const root = CARDS.find(q => q.id === 'four-towers')!;
const box = { min: { x: 96, y: 320, z: -241 }, max: { x: 153, y: 421, z: -165 } };
const tilted = (y: number): Interior => ({
  centre: [147, y, -180], half: 1.54, deep: 3.52, high: 2.57, cos: .8, sin: .6,
});
const small: Card = { id: 'two-kitchens', partOf: root.id, name: root.name, number: root.number, open: true,
  spots: {}, box, interiors: [tilted(355), tilted(373)] };

test('a kitchen owns the tile at the counter for a route and a hero on either floor, leaving its neighbours alone', () => {
  const street: Card = { ...root, box, floor: [[145, -194], [151, -194], [151, -172], [145, -172]], aloft: undefined };
  const cards = [street, small], pos = (dx: number, y: number, dz: number): Vec =>
    ({ x: 147 + dx * .8 + dz * .6, y, z: -180 - dx * .6 + dz * .8 });
  for (const y of [355, 373]) {
    const places = [[0, .02, 0, true], [1.4, 2.36, 3.41, true], [1.59, .02, .14, false], [.05, .02, -3.59, false],
      [0, -.05, 0, false], [0, 2.58, 0, false]] as const;
    for (const [x, dy, z, inside] of places) {
      const at = pos(x, y + dy, z), target = inside ? small : street;
      expect(whose(at, null, cards)).toBe(target);
      expect(named(at, small.id, cards)).toBe(target);
      expect(whose(at, street.id, cards)).toBe(target);
      expect(nearest(at, cards)).toBe(target);
      expect(whose(at, null, [{ ...small, open: undefined }, street])).toBe(street);
    }
  }
  expect(nearest(pos(0, 362, 0), [small])).toBeNull();
});

test('the kitchen block cannot take over Tower Road or the two physically supported exterior stairs', () => {
  const all = [small, ...CARDS], bodies = shapes({ phone: true }).ground.solids;
  let count = 0;
  for (const { low: [x, y, z], high: [, u, v], steps } of approaches) {
    for (let n = 0; n < steps; n++) {
      const at = { x, y: y + (u - y) * (n + 1) / steps + .03, z: z + (v - z) * (n + .5) / steps };
      expect(bodies.some(b => Math.abs(b.x - at.x) < b.hx && Math.abs(b.z - at.z) < b.hz &&
        Math.abs(b.y + b.hy + .03 - at.y) < .001)).toBe(true);
      const owner = whose(at, null);
      expect(owner).not.toBeNull();
      expect(whose(at, small.id, all)).toBe(owner);
      count++;
    }
  }
  expect(count).toBe(40);
  for (const c of CARDS.filter(c => !c.interiors)) for (const { at } of Object.values(c.spots)) {
    if (at.x < 96 || at.x > 153 || at.y < 320 || at.y > 421 || at.z < -241 || at.z > -165) continue;
    expect(whose(at, null, all)).toBe(whose(at, null));
  }
});

test('city lookups skip the room list outside its own block, even when it was last on screen', () => {
  let tried = 0;
  const rooms: Interior[] = Array.from({ length: 1000 }, () => ({ ...tilted(355),
    get centre() { tried++; return [147, 355, -180] as const; },
  }));
  const all = [{ ...small, interiors: rooms }, ...CARDS];
  const start = performance.now();
  for (let i = 0; i < 25000; i++) whose({ x: 95 - i % 200, y: 355, z: -180 }, small.id, all);
  expect(tried).toBe(0);
  expect(performance.now() - start).toBeLessThan(2500);
  expect(whose({ x: 147, y: 355.1, z: -180 }, null, all)).toBe(all[0]);
  expect(tried).toBe(1);
});
