// Cells he leaves behind go out of the physics bit by bit (Physics.sweep): nothing of them is left, and what stands stays.
import RAPIER from '@dimforge/rapier3d-compat';
import { expect, test } from 'vitest';
import { Physics, type CellGeo } from '../../src/core/physics';
import type { CellId } from '../../src/core/space';
import { upright } from '../../src/look/light/boxes';

const cell = (x: number): CellGeo => ({ boxes: Array.from({ length: 90 }, (_, i) => ({ x: x + i % 10, y: .5, z: Math.floor(i / 10), hx: .5, hy: .5, hz: .5, of: `house ${x} ${i % 7}` })) }) as unknown as CellGeo;
test('a cell goes in steps, and leaves neither bodies nor solids', async () => {
  const p = await Physics.create(), from = { bodies: p.world.bodies.len(), solids: p.world.colliders.len() }, [a, b] = ['1,1,1', '2,2,2'] as CellId[];
  p.addCell(a!, cell(0)); const one = { bodies: p.world.bodies.len(), solids: p.world.colliders.len() }; p.addCell(b!, cell(100)); p.step();
  p.removeCell(b!, true); let steps = 0; while (p.counts.leaving && steps < 100) { p.sweep(12); p.step(); steps++; }
  expect(steps).toBeGreaterThan(5); expect({ bodies: p.world.bodies.len(), solids: p.world.colliders.len() }).toEqual(one);
  p.refreshQueries(); const down = (x: number): boolean => !!p.world.castRay(new RAPIER.Ray({ x, y: 5, z: 3 }, { x: 0, y: -1, z: 0 }), 10, true); expect(down(3)).toBe(true); expect(down(103)).toBe(false);
  p.addCell(b!, cell(100)); p.step(); expect(down(103)).toBe(true); p.removeCell(a!, true); p.sweep(1e6); p.removeCell(b!, true); p.sweep(1e6); p.step(); expect({ bodies: p.world.bodies.len(), solids: p.world.colliders.len() }).toEqual(from);
});
test('55,000 boxes asked for again take no time', () => {
  const s = Array.from({ length: 55_000 }, (_, i) => ({ x: i, y: 0, z: 0, hx: 1, hy: 1, hz: 1, yaw: i % 3 ? 0 : .3 })); upright(s); for (let i = 0; i < 3; i++) upright(s); const t = performance.now(); upright(s.filter((_, i) => i % 9)); const ms = performance.now() - t; console.log(`boxes ${ms.toFixed(1)} ms`); expect(ms).toBeLessThan(150);
});
