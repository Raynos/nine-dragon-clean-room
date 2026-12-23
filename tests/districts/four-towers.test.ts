// The Four Towers: the road and the servants' lane can be walked, the small door too, nobody is put into something solid, and it costs no more than it may.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/four-towers/card';
import { people } from '../../src/districts/four-towers/people';
import { zone } from '../../src/districts/four-towers/zone';
import { A, DOOR, LANE, OUT, ROAD, ROCK, Y } from '../../src/districts/four-towers/plan';
import { type Flat, drawn, shapes, solidsOf } from '../../src/districts/four-towers/shapes';

const gap = (b: Flat, x: number, y: number, z: number): number => { if (y + 1.8 < b.y - b.hy || y + .2 > b.y + b.hy) return 99; const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); };
const all = solidsOf(), clear = (x: number, y: number, z: number): number => Math.min(...all.map((b) => gap(b, x, y, z)));
test('the road is free from end to end, 1.4 m to each side', () => { for (let z: number = ROAD.from + 1; z < ROAD.to; z += .5) expect(clear(132.5, Y, z), `z ${z}`).toBeGreaterThan(1.4); });
test('one gets through the small door and to the end of the lane', () => {
  for (let x: number = DOOR.x - 1.5; x < DOOR.x + 1.2; x += .1) expect(clear(x, ROCK, DOOR.z + .06), `x ${x.toFixed(1)}`).toBeGreaterThan(.42);
  for (let x: number = LANE.x0 + 2; x < LANE.x1 - .9; x += .25) expect(clear(x, ROCK, -139.2), `x ${x}`).toBeGreaterThan(.8);
});
test('nobody falls out of the ballroom: its glass is closed all round but for the door to the bridge, and that is free', () => {
  for (let i = 0; i < 720; i++) { const t = i / 360 * Math.PI, z = A.z + Math.cos(t) * 17.2, x = A.x + Math.sin(t) * 17.2; if (x > A.x && z > OUT.z0 - .1 && z < OUT.z1 + .1) continue; expect(clear(x, A.ball, z), `at ${i / 2} degrees`).toBeLessThan(.3); }
  for (let x = 162; x < 169; x += .1) expect(clear(x, A.ball, A.z), `x ${x.toFixed(1)}`).toBeGreaterThan(1.5);
});
test('nobody is put into something solid at a named place', () => { for (const [name, { at }] of Object.entries(card.spots)) if (!name.endsWith('-keeper')) expect(clear(at.x, at.y, at.z), name).toBeGreaterThan(.45); });
test('nobody who lives or waits here stands in something', () => {
  for (const { id, at, role } of people.stands) if (role !== 'sitter') expect(clear(at.x, at.y, at.z), id).toBeGreaterThan(.2);
  for (const { id, along } of people.rounds) for (let i = 1; i < along.length; i++) for (let t = 0; t <= 1; t += .05) { const a = along[i - 1]!, b = along[i]!; expect(clear(a.x + (b.x - a.x) * t, a.y, a.z + (b.z - a.z) * t), `${id} ${i}`).toBeGreaterThan(.35); }
  for (const c of zone.camps) for (const f of c.bands.flat()) expect(clear(f.at.x, f.at.y, f.at.z), c.id).toBeGreaterThan(.5);
});
test('it costs no more than it may', () => {
  const { b, wet } = drawn(), each = { walls: b.walls, wet, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods }, sum = Object.values(each).reduce((n, s) => n + s.triangles, 0);
  console.log(Object.entries(each).map(([k, s]) => `${k} ${s.triangles}`).join(', '), 'lamps', b.walls.lamps.length);
  expect(sum).toBeLessThan(320_000); expect(b.walls.lamps.length).toBeLessThan(60);
  const made = shapes({ phone: false }); expect(made.lamps.length).toBe(b.walls.lamps.length); console.log('lens boxes', made.look.lens?.length);
}, 60_000);
