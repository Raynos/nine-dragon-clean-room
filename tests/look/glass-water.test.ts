import { expect, it } from 'vitest';
import { Vector4 } from 'three/webgpu';
import { beadsAt, lane, waterTime } from '../../src/look/parts/glass-water';

it('allows beads to accumulate and fall with a break between runs', () => {
  expect(beadsAt(7, .1)).toBeCloseTo(0);
  expect(beadsAt(0, 1)).toBe(0);
  expect(beadsAt(1, 1)).toBe(1);
  expect(beadsAt(.5, 1)).toBeLessThan(beadsAt(.85, 1));
  const distance = (at: number) => lane(at,.47);
  expect(distance(0)).toBe(0);
  expect(distance(.3)).toBeGreaterThan(0);
  expect(distance(.4)-distance(.3)).toBeGreaterThan(distance(.2)-distance(.1));
  expect(distance(.9)).toBe(distance(.98));
  expect(distance(.9)).toBeGreaterThan(1);
});

it('stops when the storm clock pauses and switches off running drops when the rain stops', () => {
  const before = new Vector4(), after = new Vector4();
  waterTime(before, 2, .92, 1);
  waterTime(after, 2, .92, 1);
  expect(after.equals(before)).toBe(true);
  expect(before.x).not.toEqual(before.y);
  expect(before.w).toBeCloseTo(.92);
  waterTime(after, 2.15, .92, 0);
  expect(after.x).toBeGreaterThan(before.x);
  expect(after.w).toBe(0);
});
