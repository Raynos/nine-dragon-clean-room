// The small floor of whoever stands where the city's own walking floors have none (src/zone/floor.ts).
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { floorRound, makesRoom } from '../../src/zone/floor';

it('is there as soon as there is ground all round him, and he finds his way on it', async () => {
  const phys = await Physics.create(), at = { x: 100, y: 250, z: -40 };
  expect(floorRound(phys, at)).toBeNull();
  phys.addStatic([{ x: 100, y: 249.5, z: -40, hx: 6, hy: 0.5, hz: 5 }]); phys.refreshQueries();
  const nav = floorRound(phys, at)!; expect(nav).not.toBeNull();
  expect(nav.nearest(at, 0.9)).not.toBeNull(); expect(nav.lineClear(at, { x: 104, y: 250, z: -37 })).toBe(true); expect(nav.nearest({ x: 100, y: 250, z: -50 }, 0.9)).toBeNull();
});
it('whoever gets up on the very spot somebody is about to stand on goes to the way in, and nobody else does', () => {
  const at = { x: 10, y: 250, z: 5 }, way = { at: { x: 10, y: 250, z: 12 }, facing: 0 }, puts = (x: number, y = 250, to: typeof way | undefined = way) => { const went: unknown[] = []; const did = makesRoom({ hero: { pos: { x, y, z: 5 } }, put: (m) => went.push(m) }, at, to); return [did, went.length]; };
  expect(puts(10)).toEqual([true, 1]); expect(puts(11.5)).toEqual([true, 1]); expect(puts(13)).toEqual([false, 0]); expect(puts(10, 258)).toEqual([false, 0]);
  const went: unknown[] = []; expect(makesRoom({ hero: { pos: at }, put: (m) => went.push(m) }, at, undefined)).toBe(false); expect(went).toEqual([]);
});
it('lets somebody stand by an edge if he says how little floor will do for him', async () => {
  const phys = await Physics.create(), at = { x: 100, y: 250, z: -40 }; phys.addStatic([{ x: 100, y: 249.5, z: -42.5, hx: 6, hy: 0.5, hz: 5 }]); phys.refreshQueries();
  expect(floorRound(phys, at)).toBeNull(); expect(floorRound(phys, at, 8, 2)).not.toBeNull(); expect(floorRound(phys, { ...at, z: -38 }, 8, 2)).toBeNull();
});
