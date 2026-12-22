// The small floor of whoever stands where the city's own walking floors have none (src/zone/floor.ts).
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { floorRound } from '../../src/zone/floor';

it('is there as soon as there is ground all round him, and he finds his way on it', async () => {
  const phys = await Physics.create(), at = { x: 100, y: 250, z: -40 };
  expect(floorRound(phys, at)).toBeNull();
  phys.addStatic([{ x: 100, y: 249.5, z: -40, hx: 6, hy: 0.5, hz: 5 }]); phys.refreshQueries();
  const nav = floorRound(phys, at)!; expect(nav).not.toBeNull();
  expect(nav.nearest(at, 0.9)).not.toBeNull(); expect(nav.lineClear(at, { x: 104, y: 250, z: -37 })).toBe(true); expect(nav.nearest({ x: 100, y: 250, z: -50 }, 0.9)).toBeNull();
});
