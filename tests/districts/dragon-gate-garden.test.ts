import { expect, it } from 'vitest';
import { Green } from '../../src/look/green/green';
import { climber } from '../../src/look/green/plants';
import { garden } from '../../src/districts/dragon-gate/garden';

it('spends fewer triangles across the opening while resolving individual flowers at the viewer', () => {
  const then = new Green(), now = new Green();
  for (const seed of [81, 84, 87]) {
    climber(then, { seed, wide: 3.4, drop: 3.2, near: 0, flowers: .4 });
    garden(now, seed, seed === 81);
  }
  console.log({ previous: then.triangles, now: now.triangles, leaves: now.leaves });
  expect(now.triangles).toBeLessThan(then.triangles);
  const near = new Green();
  garden(near, 81, true);
  expect(near.triangles / near.leaves).toBeGreaterThan(6);
  const g = near.build(), p = g.getAttribute('position');
  expect(g.boundingBox!.getSize(g.boundingBox!.min.clone()).x).toBeGreaterThan(2.75);
  expect(g.boundingBox!.min.y).toBeLessThan(-2);
  expect(g.boundingBox!.max.y).toBeLessThan(.9);
  expect(g.boundingBox!.max.z).toBeLessThan(1.18);
  expect(Array.from(p.array).every(Number.isFinite)).toBe(true);
  const other = new Green(); garden(other, 81, true);
  expect(other.build().getAttribute('position').array).toEqual(p.array);
});
