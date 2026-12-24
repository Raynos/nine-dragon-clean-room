// The street behind the square's southern gate (D1): the middle is free down to the sea, nobody stands in a thing, the gang keeps away from the passage, and nothing lets him off the edge or behind the roofs.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card as square } from '../../src/districts/dragon-gate/card';
import { OVER } from '../../src/districts/dragon-gate/south';
import { card } from '../../src/districts/shutter-street/card';
import { HOOPS, MAST } from '../../src/districts/shutter-street/keys';
import { people } from '../../src/districts/shutter-street/people';
import { EAST, MID, NORTH, ROOF, SOUTH, WEST, Y, guards } from '../../src/districts/shutter-street/plan';
import { shapes, streetSolids } from '../../src/districts/shutter-street/shapes';
import { stood } from '../../src/districts/shutter-street/things';
import { Wheel, rings } from '../../src/districts/shutter-street/wheel';
import { zone } from '../../src/districts/shutter-street/zone';
import { PAGE } from '../../src/sound/page';

const ALL = [...streetSolids(), ...stood()].filter((b) => !b.edge && b.tone === 'wall'), yawOf = (b: Solid): number => (b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0);
const within = (b: Solid, x: number, z: number, more = 0): boolean => { const yaw = yawOf(b), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
const at = (x: number, z: number, more: number): Solid | undefined => ALL.find((b) => within(b, x, z, more));

test('on both sides of what stands in the middle a way 1.8 m wide is free, from the passage to the benches', () => { for (const x of [-2.6, 4.5]) for (let z = NORTH; z < 241; z += .1) expect(at(x, z, .9), `${x}, ${z.toFixed(1)}`).toBeUndefined(); });
test('nothing stands where the locks\' men fight', () => { const { min, max } = zone.camps[0]!.box; for (let z = min.z; z < max.z; z += .25) for (let x = WEST + 2.4; x < EAST - 2.4; x += .25) expect(at(x, z, .1), `${x}, ${z}`).toBeUndefined(); });
test('the keys hang over his head, and clear of the houses', () => { for (const { y, r, to } of HOOPS) { expect(y - to - .5).toBeGreaterThan(2.4); expect(MAST[0] - r).toBeGreaterThan(WEST + .8); expect(MAST[0] + r).toBeLessThan(EAST - .8); } });
test('the hoops turn, faster when he runs through under them, and then slow down again', () => {
  const w = new Wheel(), m = new THREE.Matrix4(), yaw = (): number => { w.movers[0]!.at(0, m); return Math.atan2(m.elements[8]!, m.elements[0]!); }, pace = (): number => { const a = yaw(); w.puts(1 / 60); return ((yaw() - a + Math.PI * 3) % (Math.PI * 2) - Math.PI) * 60; };
  const calm = pace(); expect(Math.abs(calm)).toBeGreaterThan(.05); w.passes({ x: MAST[0] + 9, y: Y, z: MAST[1] }, 5, 1); w.passes({ x: MAST[0] + 2, y: Y, z: MAST[1] }, 0, 1); expect(w.push).toBe(0);
  for (let i = 0; i < 90; i++) w.passes({ x: MAST[0] + 2, y: Y, z: MAST[1] }, 5, 1 / 60); expect(w.push).toBe(1); expect(Math.abs(pace())).toBeGreaterThan(Math.abs(calm) * 3); const loud = w.rings; for (let i = 0; i < 60 * 40; i++) w.puts(1 / 60); expect(w.push).toBeLessThan(.01); expect(w.rings).toBeLessThan(loud);
});
test('they ring only near him, and not each time the picture is drawn', () => {
  let made = 0; const node = { connect: (n: unknown) => n, disconnect() { /* */ }, gain: { setValueAtTime() { /* */ }, linearRampToValueAtTime() { /* */ }, exponentialRampToValueAtTime() { /* */ } }, frequency: { value: 0 }, start() { made++; }, stop() { /* */ } }, ctx = { currentTime: 0, createOscillator: () => node, createGain: () => node } as unknown as AudioContext, was = PAGE.audio;
  PAGE.audio = { into: () => ({ ctx, to: node }) } as unknown as typeof PAGE.audio; const pos = { x: MAST[0] + 3, y: Y, z: MAST[1] }, w = new Wheel(), r = rings({ hero: { pos } } as unknown as Parameters<typeof rings>[0], w, () => .5);
  for (let i = 0; i < 600; i++) { w.puts(1 / 60); r.draw!(1 / 60); } expect(made).toBeGreaterThan(4); expect(made).toBeLessThan(200); pos.z += 60; made = 0; for (let i = 0; i < 600; i++) r.draw!(1 / 60); expect(made).toBe(0); PAGE.audio = was;
});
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
test('it is drawn without a hole in its numbers, and with few lamps', () => { const { look, lamps } = shapes({ phone: false }); let n = 0; for (const q of [...Object.values(look.shapes), look.wet, ...new Wheel().movers.map((v) => v.shape)]) n += q?.triangles ?? 0; expect(n).toBeLessThan(190_000); console.log(n, 'triangles,', lamps.length, 'lamps'); expect(n).toBeGreaterThan(3000); expect(lamps.length).toBeLessThan(24); });
