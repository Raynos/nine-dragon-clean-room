import { expect, test } from 'vitest';
import { Maker } from '../../src/fronts/make';
import { CityFronts, nameOf, packFronts } from '../../src/fronts/plain';
import type { Box } from '../../src/fronts/around';
import { PART, STRIDE } from '../../src/fronts/eaves';

const wall = (x: number, yaw: number): Box => ({
  x, y: 132, z: 14, hx: 10, hy: 17, hz: 8, paint: { as: 64, tint: 9, pitch: 2.9 },
  rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
});

test.each([0, .431, 1.72])('distant eaves grow from the same sides as occupied bays, yaw %s', yaw => {
  const houses = [wall(34, yaw)], city = new CityFronts(packFronts(houses)), maker = new Maker(city);
  const id = city.cells[0]!;
  expect(maker.eaves(id)).toHaveLength(0);
  maker.stands(id, [[nameOf(houses[0]!), 9, 0xBA9266]]);
  const parts = maker.eaves(id);
  const types = new Set<number>();
  let coolers = 0, balconies = 0, rails = 0, posts = 0;
  const opening = city.in(id).flatMap(f => f.bays);
  expect(parts.length % STRIDE).toBe(0);
  expect(parts.length).toBeGreaterThan(20 * STRIDE);
  expect(parts.every(Number.isFinite)).toBe(true);
  for (let i = 0; i < parts.length; i += STRIDE) {
    const x = parts[i]! - 34, z = parts[i + 2]! - 14;
    const localX = x * Math.cos(yaw) - z * Math.sin(yaw), localZ = x * Math.sin(yaw) + z * Math.cos(yaw);
    const a = parts[i + 3]!, b = parts[i + 7]!;
    expect(a * a + b * b).toBeCloseTo(1, 4);
    const side = Math.abs(a * Math.cos(yaw) - b * Math.sin(yaw)) > .5;
    expect(side ? Math.abs(localX) : Math.abs(localZ)).toBeCloseTo(side ? 10 : 8, 3);
    expect(x * a + z * b).toBeGreaterThan(7.99);
    expect(parts[i + 6]).toBeGreaterThan(.04);
    expect(parts[i + 6]).toBeLessThanOrEqual(1.2);
    const kind = parts[i + 11]!;
    if (kind === PART.cooler) coolers++;
    if (kind === PART.slab) balconies++;
    if (kind === PART.rail) rails++;
    if (kind === PART.post) {
      posts++;
      expect(parts[i+5]).toBeCloseTo(.98);
      expect(parts[i+6]).toBeCloseTo(.95);
    }
    types.add(kind);
  }
  expect(types.size).toBeGreaterThanOrEqual(4);
  expect(coolers).toBe(opening.flatMap(b => b.hung).filter(h => h.is === 'airbox').length);
  expect(balconies).toBe(opening.filter(b => b.fill.is === 'balcony').length);
  expect(rails).toBeGreaterThan(0);
  expect(posts).toBe(2 * rails);
  maker.stands(id, []);
  expect(maker.eaves(id)).toHaveLength(0);
  maker.stands(id, [[nameOf(houses[0]!), 9, 0xBA9266]]);
  expect(maker.eaves(id)).toEqual(parts);
});
