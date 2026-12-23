// The street behind the square's southern gate (D1): the middle is free down to the sea, nobody stands in a thing, the gang keeps away from the passage, and nothing lets him off the edge or behind the roofs.
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card as square } from '../../src/districts/dragon-gate/card';
import { OVER } from '../../src/districts/dragon-gate/south';
import { card } from '../../src/districts/shutter-street/card';
import { people } from '../../src/districts/shutter-street/people';
import { EAST, MID, NORTH, ROOF, SOUTH, WEST, Y, guards } from '../../src/districts/shutter-street/plan';
import { shapes, streetSolids } from '../../src/districts/shutter-street/shapes';
import { stood } from '../../src/districts/shutter-street/things';
import { zone } from '../../src/districts/shutter-street/zone';

const ALL = [...streetSolids(), ...stood()].filter((b) => !b.edge && b.tone === 'wall'), yawOf = (b: Solid): number => (b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0);
const within = (b: Solid, x: number, z: number, more = 0): boolean => { const yaw = yawOf(b), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
const at = (x: number, z: number, more: number): Solid | undefined => ALL.find((b) => within(b, x, z, more));

test('the middle of the street is free, 2 m to each side, from the passage to the benches', () => { for (let z = NORTH; z < 241; z += .1) expect(at(MID, z, 2), z.toFixed(1)).toBeUndefined(); });
test('the square has the same gate', () => { const here = card.ways![0]!, there = square.ways!.find((w) => w.to === card.id)!; expect(there.at.x).toBe(here.at.x); expect(there.at.z).toBe(here.at.z); expect(here.to).toBe(square.id); expect(NORTH).toBe(OVER[3]); });
test('nobody stands or walks in a thing', () => {
  for (const { id, at: p, role } of people.stands) if (role !== 'sitter') expect(at(p.x, p.z, .22), id).toBeUndefined();
  for (const { id, along } of people.rounds) along.slice(1).forEach((b, i) => { const a = along[i]!; for (let k = 0; k <= 1; k += .02) expect(at(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, .3), id).toBeUndefined(); });
});
test('the gang is 40 m from the passage and more, and has nobody of the street in its midst', () => {
  const { box, bands } = zone.camps[0]!; expect(box.min.z - NORTH).toBeGreaterThan(40);
  for (const { at: p } of bands.flat()) { expect(at(p.x, p.z, .5)).toBeUndefined(); expect(p.z > box.min.z && p.z < box.max.z).toBe(true); }
  for (const { id, at: p } of [...people.stands, ...people.rounds.flatMap(({ id: n, along }) => along.map((q) => ({ id: n, at: q })))]) expect(p.z < box.min.z - 4 || p.z > box.max.z + 4, id).toBe(true);
});
test('at the edge a railing from stall to stall, and over it, as behind the roofs, he is held from the street\'s side', () => {
  for (let x = WEST + .1; x < EAST; x += .1) { expect(ALL.some((b) => b.y < Y + 1.2 && within(b, x, SOUTH + .12, .02)), `rail ${x.toFixed(1)}`).toBe(true); expect(streetSolids().some((b) => b.edge && within(b, x, SOUTH + .12, .02)), `held ${x.toFixed(1)}`).toBe(true); }
  for (const b of guards()) { const yaw = yawOf(b); expect(((MID - b.x) * Math.sin(yaw) + (200 - b.z) * Math.cos(yaw)) * b.edge!).toBeLessThan(0); expect(b.y + b.hy).toBeGreaterThan(ROOF.y + 20); }
});
test('it is drawn without a hole in its numbers, and with few lamps', () => { const { look, lamps } = shapes({ phone: false }); let n = 0; for (const q of [...Object.values(look.shapes), look.wet]) n += q?.triangles ?? 0; console.log(n, 'triangles,', lamps.length, 'lamps'); expect(n).toBeGreaterThan(3000); expect(n).toBeLessThan(120_000); expect(lamps.length).toBeLessThan(24); });
