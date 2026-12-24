// The way from Station Road to Hum Street (D24): the iron steps up to Hum Street hold him all the way, he fits between their railings, and where the city left the stair's streets open there is a railing now.
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/hum-stair/card';
import { climbSolids, DOWN, HUM, LOW, STREETS, treads, WALLS } from '../../src/districts/hum-stair/plan';
import { shapes } from '../../src/districts/hum-stair/shapes';

const ALL = climbSolids(), within = (b: Solid, x: number, z: number, more = 0): boolean => { const yaw = 2 * Math.atan2(b.rot!.y, b.rot!.w), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
const floor = (x: number, z: number): number => Math.max(LOW, ...ALL.filter((b) => b.tone === 'floor' && within(b, x, z)).map((b) => b.y + b.hy)), wall = (x: number, y: number, z: number, more: number, edge = false): boolean => ALL.some((b) => b.tone === 'wall' && !!b.edge === edge && y > b.y - b.hy && y < b.y + b.hy && within(b, x, z, more));
const mid = (HUM.x0 + HUM.x1) / 2, top = (HUM.z0 + HUM.z1) / 2;

test('from the street at 211 up to Hum Street no step is higher than 18 cm, and he fits between the railings', () => {
  let was = LOW; for (let z = HUM.foot + .5; z >= top; z -= .05) { const y = floor(mid, z); expect(y - was, `z ${z.toFixed(2)}`).toBeGreaterThanOrEqual(-.001); expect(y - was, `z ${z.toFixed(2)}`).toBeLessThan(.18); was = y; expect(wall(mid, y + .7, z, .4), `z ${z.toFixed(2)}`).toBe(false); }
  expect(was).toBeCloseTo(HUM.y, 5); for (let x = mid; x <= HUM.out; x += .1) { expect(floor(x, top)).toBeCloseTo(HUM.y, 5); expect(wall(x, HUM.y + .7, top, .4), `x ${x.toFixed(1)}`).toBe(false); } expect(treads()).toHaveLength(HUM.n);
});
test('the iron steps have a railing and an unseen edge along both sides, and round the landing', () => {
  for (const x of [HUM.x0 + .04, HUM.x1 - .04]) for (let z = HUM.z1 + .1; z < -111.2; z += .1) { const y = floor(mid, z); expect(wall(x, y + .8, z, .03), `x ${x} z ${z.toFixed(1)}`).toBe(true); expect(wall(x, y + 2.4, z, .1, true), `edge x ${x} z ${z.toFixed(1)}`).toBe(true); }
  for (let x = HUM.x0 + .1; x < HUM.out; x += .1) { expect(wall(x, HUM.y + .8, HUM.z0 + .04, .03)).toBe(true); expect(wall(x, HUM.y + 2.4, HUM.z0 + .04, .1, true)).toBe(true); }
});
test('every edge has its drop on the side away from him', () => {
  for (const b of ALL) if (b.edge) { const yaw = 2 * Math.atan2(b.rot!.y, b.rot!.w), out = [Math.sin(yaw) * b.edge, Math.cos(yaw) * b.edge] as const, iron = b.z < -111 && b.x < HUM.out + .1 && b.y < HUM.y + 6 && b.x > HUM.x0, [x, z] = iron ? (Math.abs(out[1]) > .7 ? [b.x, top] : [mid, b.z]) : /* (over the wall of the house at the road's end it holds whoever stands on Station Road, east of it) */ b.y > 250 && b.x > 101.5 && b.z > -77 ? [106, -74] : b.y > 250 && b.x > 79 ? [81, -107] : [75, -101.5]; expect((b.x - x!) * out[0] + (b.z - z!) * out[1], `${b.x.toFixed(1)} ${b.y.toFixed(1)} ${b.z.toFixed(1)}`).toBeGreaterThan(0); }
});
test('the ends of the stair\'s three streets are closed, but for the iron steps', () => {
  for (const y of STREETS) { for (let x = 67.4; x < 71.8; x += .2) if (y !== LOW || x < 68.6 /* (from there on the wire bridge begins) */) expect(wall(x, y + .7, -96.55 - .25 * (x - 67.2) / 4.7, .06), `south ${y} ${x.toFixed(1)}`).toBe(true); for (let x = 66.7; x < (y === LOW ? HUM.x0 - .1 : 71.3); x += .2) expect(wall(x, y + .7, -110.75 - .23 * (x - 66.5) / 4.9, .08), `north ${y} ${x.toFixed(1)}`).toBe(true); }
});
test('the ways lie in the district\'s box, and it is drawn without a hole in its numbers', () => {
  for (const { at } of card.ways!) for (const k of ['x', 'y', 'z'] as const) { expect(at[k], `${k} ${at[k]}`).toBeGreaterThanOrEqual(card.box.min[k] - .01); expect(at[k]).toBeLessThanOrEqual(card.box.max[k] + .01); }
  expect(DOWN[1]).toBe(LOW); expect(WALLS.length).toBeGreaterThan(4); const { look, lamps } = shapes({ phone: false }); let n = 0; for (const s of Object.values(look.shapes)) n += s.triangles; expect(n).toBeGreaterThan(5_000); expect(n).toBeLessThan(120_000); expect(lamps.length).toBeLessThan(40);
});
