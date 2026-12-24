// The gardens behind the dam: their ways are free, paved without a hole and wide enough, nobody stands in a bed, his places are free, the railing runs along the whole drop, and the opening in the road's
// wall lies where the way in begins.
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/dam-gardens/card';
import { people } from '../../src/districts/dam-gardens/people';
import { BEDS } from '../../src/districts/dam-gardens/plan';
import * as made from '../../src/districts/dam-gardens/shapes';
import { DROP, GATE, RUNS, Y } from '../../src/districts/dam-gardens/where';
import { zone } from '../../src/districts/dam-gardens/zone';
import * as road from '../../src/districts/north-road-east/shapes';

type XZ = readonly [number, number];
const yaw = (b: Solid): number => (b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0), within = (b: Solid, x: number, z: number, more = 0): boolean => { const a = yaw(b), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) <= b.hx + more && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) <= b.hz + more; };
const FLOOR = made.ground().filter((s) => s.tone === 'floor'), THINGS = made.stood().filter((b) => b.y - b.hy < Y + 2.3), paved = (x: number, z: number): boolean => FLOOR.some((b) => within(b, x, z)), thing = (x: number, z: number, more: number, of = THINGS): Solid | undefined => of.find((b) => within(b, x, z, more));
const places = (along: readonly XZ[], step: number): XZ[] => along.slice(1).flatMap(([bx, bz], i) => { const [ax, az] = along[i]!, n = Math.ceil(Math.hypot(bx - ax, bz - az) / step); return Array.from({ length: n + 1 }, (_, k): XZ => [ax + (bx - ax) * k / n, az + (bz - az) * k / n]); });
const where = ([x, z]: XZ, name = ''): string => `${name} ${x.toFixed(1)}, ${z.toFixed(1)}`;

test('its ways are paved without a hole, and nothing stands within so many metres of their middle', () => {
  const WAYS: readonly (readonly [free: number, ...XZ[]])[] = [[1.2, [92, -187.3], [98.8, -187.3], [98.8, -205], [98.8, -226], [98.8, -240.8]], [1, [107.1, -180], [107.1, -211.6]], [.9, [98.8, -202.8], [107, -202.8]], [.8, [98.8, -233.3], [118, -233.3]], [.8, [98.8, -240.9], [108, -240.9]], [.7, [98.8, -240.9], [98.8, -247]], [1, [98.8, -230], [91, -230.2], [91, -236.4]]];
  for (const [free, ...along] of WAYS) for (const p of places(along, .5)) { expect(paved(...p), where(p)).toBe(true); expect(thing(...p, free), where(p)).toBeUndefined(); }
});
test('nobody stands or walks in a thing, and all of them on the ground', () => {
  for (const { id, at: p, role } of people.stands) { expect(paved(p.x, p.z), id).toBe(true); if (role !== 'sitter') expect(thing(p.x, p.z, .2), id).toBeUndefined(); }
  for (const { id, along } of people.rounds) for (const p of places(along.map((q) => [q.x, q.z] as const), .2)) { expect(paved(...p), where(p, id)).toBe(true); expect(thing(...p, .25), where(p, id)).toBeUndefined(); }
});
test('his places are free and on the ground', () => { for (const [name, { at: p }] of Object.entries(card.spots)) { expect(paved(p.x, p.z), name).toBe(true); expect(thing(p.x, p.z, .3), name).toBeUndefined(); } });
test('no bed lies in another one, nor in a run or a shed', () => { BEDS.forEach((b, i) => { for (const p of [[b.x, b.z], [b.x - b.long / 2, b.z], [b.x + b.long / 2, b.z]] as const) { expect(paved(...p), where(p)).toBe(true); expect(THINGS.filter((t) => within(t, ...p) && !(t.x === b.x && t.z === b.z)), where(p, String(i))).toEqual([]); } }); });
test('the railing stands along the whole drop', () => { const all = made.edge.solids(); for (const p of places(DROP, .3)) expect(all.some((b) => b.tone === 'wall' && !b.edge && within(b, ...p, .3)), where(p)).toBe(true); });
test('the road\'s wall is open where the way in begins, and each run where its gate is', () => {
  const wall = road.ground().filter((b) => b.tone === 'wall' || b.edge); for (let z = GATE.z[0] + .75; z < GATE.z[1] - .7; z += .25) for (const x of [90.8, 91.4, 92]) expect(thing(x, z, .3, wall), `${x}, ${z.toFixed(1)}`).toBeUndefined();
  for (const [i, r] of RUNS.entries()) for (const d of [-.5, 0, .5]) expect(thing((i ? r.x0 : r.x1) + d, (r.z0 + r.z1) / 2, .3), String(i)).toBeUndefined();
});
test('there is a reason to go there, and it is quiet', () => { expect(zone.camps).toEqual([]); expect(zone.jobs.length).toBeGreaterThan(2); expect(zone.finds!.views.length).toBeGreaterThan(1); expect(zone.finds!.hidden.length).toBeGreaterThan(2); });
test('what it draws', () => { const { look, lamps } = made.shapes({ phone: false }); let n = 0; for (const [k, s] of Object.entries({ ...look.shapes, green: look.green, wet: look.wet })) { console.log(k, s?.triangles ?? 0); n += s?.triangles ?? 0; } console.log(n, 'triangles,', lamps.length, 'lamps'); expect(n).toBeLessThan(330_000); expect(lamps.length).toBeLessThan(40); });
