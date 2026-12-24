// The meadow behind the dam: its stones lead over grass without a hole and nothing stands on them, nobody stands in a thing, his places are free, the railing runs along the whole drop, and the wall over
// the corner is open where the way in begins.
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/dam-meadow/card';
import { people } from '../../src/districts/dam-meadow/people';
import * as made from '../../src/districts/dam-meadow/shapes';
import { DROP, GATE, STEPS, Y } from '../../src/districts/dam-meadow/where';
import { zone } from '../../src/districts/dam-meadow/zone';
import * as dam from '../../src/districts/north-dam/shapes';

type XZ = readonly [number, number];
const yaw = (b: Solid): number => (b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0), within = (b: Solid, x: number, z: number, more = 0): boolean => { const a = yaw(b), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) <= b.hx + more && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) <= b.hz + more; };
const FLOOR = made.ground().filter((s) => s.tone === 'floor'), THINGS = made.stood().filter((b) => b.y - b.hy < Y + 2.1), grass = (x: number, z: number): boolean => FLOOR.some((b) => within(b, x, z)), thing = (x: number, z: number, more: number, of = THINGS): Solid | undefined => of.find((b) => within(b, x, z, more));
const places = (along: readonly XZ[], step: number): XZ[] => along.slice(1).flatMap(([bx, bz], i) => { const [ax, az] = along[i]!, n = Math.ceil(Math.hypot(bx - ax, bz - az) / step); return Array.from({ length: n + 1 }, (_, k): XZ => [ax + (bx - ax) * k / n, az + (bz - az) * k / n]); });
const where = ([x, z]: XZ, name = ''): string => `${name} ${x.toFixed(1)}, ${z.toFixed(1)}`;

test('its stones lie on grass without a hole, and nothing stands within 0.8 m of them', () => { for (const way of STEPS) for (const p of places(way, .4)) { expect(grass(...p), where(p)).toBe(true); expect(thing(...p, .8), where(p)).toBeUndefined(); } });
test('nobody stands or walks in a thing, and all of them on the grass', () => {
  for (const { id, at: p } of people.stands) { expect(grass(p.x, p.z), id).toBe(true); expect(thing(p.x, p.z, .15), id).toBeUndefined(); }
  for (const { id, along } of people.rounds) for (const p of places(along.map((q) => [q.x, q.z] as const), .2)) { expect(grass(...p), where(p, id)).toBe(true); expect(thing(...p, .25), where(p, id)).toBeUndefined(); }
});
test('his places are free and on the grass', () => { for (const [name, { at: p }] of Object.entries(card.spots)) { expect(grass(p.x, p.z), name).toBe(true); expect(thing(p.x, p.z, .3), name).toBeUndefined(); } });
test('the railing stands along the whole drop', () => { const all = made.edge.solids(); for (const p of places(DROP, .3)) expect(all.some((b) => b.tone === 'wall' && !b.edge && within(b, ...p, .3)), where(p)).toBe(true); });
test('the wall over the corner is open where the way in begins, and shut beside it', () => {
  const wall = dam.ground().filter((b) => b.tone === 'wall' || b.edge), on = (k: number): XZ => [GATE.from[0] + (GATE.to[0] - GATE.from[0]) * k, GATE.from[1] + (GATE.to[1] - GATE.from[1]) * k];
  for (const k of [.25, .5, .75]) { expect(thing(...on(k), .3, wall), String(k)).toBeUndefined(); expect(grass(...on(k)) || dam.ground().some((b) => b.tone === 'floor' && within(b, ...on(k))), String(k)).toBe(true); } for (const k of [-.3, 1.3]) expect(thing(...on(k), .3, wall), String(k)).toBeDefined();
});
test('it is quiet there, and one can sit', () => { expect(zone.camps).toEqual([]); expect(zone.seats).toHaveLength(2); expect(zone.jobs.length).toBeGreaterThan(1); });
test('what it draws', () => { const { look, lamps } = made.shapes({ phone: false }); let n = 0; for (const s of Object.values({ ...look.shapes, green: look.green, wet: look.wet })) n += s?.triangles ?? 0; console.log(n, 'triangles,', lamps.length, 'lamps'); expect(n).toBeLessThan(260_000); expect(lamps.length).toBeLessThan(10); });
