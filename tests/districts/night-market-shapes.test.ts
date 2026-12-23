import { expect, it } from 'vitest';
import { shapes } from '../../src/districts/night-market/shapes';
import { HOLE } from '../../src/night/stair-house';
import { CARDS } from '../../src/zone/city/district';

it('the worker draws the market with every stall in its place, no broken one out of sight, and a hole in the floor where the flights go on down', () => {
  const { look, lamps, solids, ground, prints } = shapes({ phone: false }), names = Object.keys(look.shapes), down = CARDS.some((c) => c.id === 'the-well' && !!c.spots['stair-head']);
  expect(names).toEqual(expect.arrayContaining(['market', 'peace'])); expect(names).not.toContain('far'); expect(Object.values(look.shapes).every((s) => s.triangles > 0)).toBe(true);
  expect(lamps!.length).toBeGreaterThan(100); expect(prints.some((q) => q.name as string === 'market')).toBe(true); expect(look.wet!.triangles).toBeGreaterThan(0); expect(look.goods!.triangles).toBeGreaterThan(10_000);
  const x = (HOLE[0] + HOLE[2]) / 2, z = (HOLE[1] + HOLE[3]) / 2, over = (all: readonly { x: number; y: number; z: number; hx: number; hz: number }[]): boolean => all.some((q) => q.y < 0 && Math.abs(q.x - x) < q.hx && Math.abs(q.z - z) < q.hz);
  if (down) { expect(over(solids!)).toBe(false); expect(over(ground.solids)).toBe(false); }
}, 60000);
