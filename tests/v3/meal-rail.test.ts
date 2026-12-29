import { expect, test } from 'vitest';
import { card } from '../../src/districts/meal-rail/card';
import { people } from '../../src/districts/meal-rail/people';
import { shapes } from '../../src/districts/meal-rail/shapes';
import { at, bend, HIGH, LOW, STAIR, stops } from '../../src/districts/meal-rail/site';
import type { Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import { standing, type RoofRow } from '../../src/zone/city/roofs';

const inBox = (q: Vec, b: Solid, r = .32) => {
  const a = b.rot ? Math.atan2(b.rot.y, b.rot.w) * 2 : 0, c = Math.cos(a), s = Math.sin(a);
  const dx = q.x - b.x, dz = q.z - b.z;
  return b.y + b.hy > q.y + .18 && b.y - b.hy < q.y + 1.91
    && Math.abs(dx * c - dz * s) < b.hx + r && Math.abs(dz * c + dx * s) < b.hz + r;
};

test('the old scattered huts, arbour, cooler and closed pavilion do not survive under the meal line', () => {
  const fixtures: RoofRow[] = [[8, 82.1, 211, -1.6, 180, 855], [7, 101.7, 211, -5, 206, 564],
    [11, 97.7, 211, -2.5, 296, 538], [0, 69.4, 211, .1, 180, 929], [0, 90.3, 211, .7, 0, 319]];
  expect(standing(fixtures, [card])).toEqual([]);
});

test.each([false, true])('two-way passage, service steps and every working position clear a standing body, phone %s', (phone) => {
  const { ground, look } = shapes({ phone }), bodies = ground.solids;
  const clear = (p: Vec) => {
    const hit = bodies.find((b) => inBox(p, b));
    if (hit) throw new Error(JSON.stringify({ at: p, hit }));
  };
  for (let i = 0; i < 61; i++) for (const side of [-.64, 0, .64]) {
    const x = 52.5 + i;
    clear(x < 95 ? at(x, -.7 + side) : bend(x - 95, side));
  }
  for (const p of Object.values(stops)) clear(p);
  for (const person of people.stands) clear(person.at);
  for (const p of people.rounds) for (let n = 1; n < p.along.length; n++) {
    const a = p.along[n - 1], b = p.along[n];
    for (let j = 0; j <= 20; j++) clear({ x: a.x + (b.x - a.x) * j / 20, y: a.y + (b.y - a.y) * j / 20, z: a.z + (b.z - a.z) * j / 20 });
  }
  const { x, near, far, count, run } = STAIR, stair = bodies.filter((b) => b.tone === 'floor' && b.x > x && b.x < x + run && b.z > near && b.z < far);
  expect(stair).toHaveLength(count);
  const levels = [HIGH, ...stair.map((b) => b.y + b.hy)];
  expect(levels.at(-1)).toBeCloseTo(LOW);
  for (let i = 1; i <= count; i++) {
    expect(levels[i - 1] - levels[i]).toBeLessThan(.21);
    expect(stair[i - 1].hz).toBeGreaterThanOrEqual(1);
    expect(stair[i - 1].z - stair[i - 1].hz).toBeGreaterThan(3.3);
  }
  expect(look.shapes['meal-rail'].triangles).toBeGreaterThan(0);
});

test('work never duplicates a named body where days meet, and the lower trip has a shift of its own', () => {
  const peopleHere = [...people.stands, ...people.rounds];
  for (let hour = 0; hour < 24; hour += .25) {
    const who = peopleHere.filter(({ hours }) => {
      const [a, b] = hours!;
      return a < b ? hour >= a && hour < b : hour >= a || hour < b;
    }).map((p) => p.is);
    expect(new Set(who).size).toBe(who.length);
    expect(who.length).toBeGreaterThan(0);
  }
  expect(people.rounds.some((p) => p.along.every((q) => q.y < 206))).toBe(true);
});
