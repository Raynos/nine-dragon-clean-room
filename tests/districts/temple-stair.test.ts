// Coffin Row's stepped bridge and the western stair up to 180 (D8): the steps hold him all the way, he fits between the railings, and the path at 180 is closed but for its two gates.
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/temple-stair/card';
import { far, HALF, LOW, near, on, solids, STREET, TOP, treads, WEST, YARD } from '../../src/districts/temple-stair/plan';
import { shapes } from '../../src/districts/temple-stair/shapes';

const ALL = solids(), within = (b: Solid, x: number, z: number, more = 0): boolean => { const yaw = 2 * Math.atan2(b.rot!.y, b.rot!.w), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
const floor = (x: number, z: number): number => Math.max(0, ...ALL.filter((b) => b.tone === 'floor' && within(b, x, z)).map((b) => b.y + b.hy)), wall = (x: number, y: number, z: number, more: number, edge = false): boolean => ALL.some((b) => b.tone === 'wall' && !!b.edge === edge && y > b.y - b.hy && y < b.y + b.hy && within(b, x, z, more));

test('over the bridge no step is higher than 18 cm, and he fits between the railings', () => {
  let was = LOW; for (const a of [-.7, 0, .7]) { was = LOW; for (let s = near(a) + .1; s < far(a) - .05; s += .05) { const [x, , z] = on(s, a), y = floor(x, z); expect(y - was, `s ${s.toFixed(2)} a ${a}`).toBeGreaterThanOrEqual(-.001); expect(y - was, `s ${s.toFixed(2)} a ${a}`).toBeLessThan(.18); was = y; } expect(was).toBeCloseTo(STREET, 5); }
  for (let s = near(0) + .3; s < far(0); s += .1) { const [x, , z] = on(s, 0); expect(wall(x, floor(x, z) + .7, z, .45), `s ${s.toFixed(1)}`).toBe(false); } expect(treads().length).toBeGreaterThan(20);
});
test('both its railings and their unseen edges run on without a gap', () => {
  for (const a of [HALF - .06, .06 - HALF]) for (let s = near(a) + .15; s < far(a) - .1; s += .1) { const [x, , z] = on(s, a), y = Math.max(floor(...on(s, a * .8).filter((_, i) => i !== 1) as [number, number]), LOW); expect(wall(x, y + .75, z, .03), `a ${a} s ${s.toFixed(1)}`).toBe(true); expect(wall(x, y + 2.4, z, .1, true), `edge a ${a} s ${s.toFixed(1)}`).toBe(true); }
});
test('the path at 180 is open only at the two gates, and every edge has its drop on the far side', () => {
  const north = (x: number): boolean => wall(x, TOP + .7, -40.9, .16); for (let x = -123.2; x < -118.2; x += .2) expect(north(x), x.toFixed(1)).toBe(true); expect(north(YARD.x)).toBe(false);
  const [x, , z] = WEST.at; expect(wall(x, TOP + .7, z, .4)).toBe(false); for (const b of ALL) if (b.edge) expect(Math.abs(b.edge)).toBe(1);
});
test('its gates lie in its box, and it is drawn without a hole in its numbers', () => {
  for (const { at, to } of card.ways!) for (const k of ['x', 'y', 'z'] as const) { expect(at[k], `${to} ${k}`).toBeGreaterThanOrEqual(card.box.min[k]); expect(at[k], `${to} ${k}`).toBeLessThanOrEqual(card.box.max[k]); }
  const { look, lamps } = shapes({ phone: false }); let n = 0; for (const s of Object.values(look.shapes)) n += s.triangles; expect(n).toBeGreaterThan(5_000); expect(n).toBeLessThan(160_000); expect(lamps.length).toBeLessThan(40); console.log('triangles', n, 'lamps', lamps.length);
});
