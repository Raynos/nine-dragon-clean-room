// The Four Towers: the road and the servants' lane can be walked, the small door too, nobody is put into something solid, and it costs no more than it may.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/four-towers/card';
import { DOOR, LANE, ROAD, ROCK, Y } from '../../src/districts/four-towers/plan';
import { type Flat, drawn, shapes, solidsOf } from '../../src/districts/four-towers/shapes';

const gap = (b: Flat, x: number, y: number, z: number): number => { if (y + 1.8 < b.y - b.hy || y + .2 > b.y + b.hy) return 99; const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); };
const all = solidsOf(), clear = (x: number, y: number, z: number): number => Math.min(...all.map((b) => gap(b, x, y, z)));
test('the road is free from end to end, 1.4 m to each side', () => { for (let z: number = ROAD.from + 1; z < ROAD.to; z += .5) expect(clear(132, Y, z), `z ${z}`).toBeGreaterThan(1.4); });
test('one gets through the small door and to the end of the lane', () => {
  for (let x: number = DOOR.x - 1.5; x < DOOR.x + 1.2; x += .1) expect(clear(x, ROCK, DOOR.z + .06), `x ${x.toFixed(1)}`).toBeGreaterThan(.42);
  for (let x: number = LANE.x0 + 2; x < LANE.x1; x += .25) expect(clear(x, ROCK, -139.2), `x ${x}`).toBeGreaterThan(.8);
});
test('nobody is put into something solid at a named place', () => { for (const [name, { at }] of Object.entries(card.spots)) expect(clear(at.x, at.y, at.z), name).toBeGreaterThan(.45); });
test('it costs no more than it may', () => {
  const { b, wet } = drawn(), each = { walls: b.walls, wet, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods }, sum = Object.values(each).reduce((n, s) => n + s.triangles, 0);
  console.log(Object.entries(each).map(([k, s]) => `${k} ${s.triangles}`).join(', '), 'lamps', b.walls.lamps.length);
  expect(sum).toBeLessThan(320_000); expect(b.walls.lamps.length).toBeLessThan(60);
  const made = shapes({ phone: false }); expect(made.lamps.length).toBe(b.walls.lamps.length); console.log('lens boxes', made.look.lens?.length);
}, 60_000);
