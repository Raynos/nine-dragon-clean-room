// The low road's eastern half (D10, W6): what falls off the city lands in the net and stays there while he looks, and what was found hangs on the pillars without standing in anybody's way.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { ALL, EVERY, FIRST, FROM, Falls, WHAT, fallen, gives, hears, long, since } from '../../src/districts/low-road-east/falls';
import { BAYS, FACES, TABLE, foundSolids } from '../../src/districts/low-road-east/found';
import { BURNS, FREE, high, net } from '../../src/districts/low-road-east/net';
import { people } from '../../src/districts/low-road-east/people';
import { NET, WAY, Y } from '../../src/districts/low-road-east/where';
import { PAGE } from '../../src/sound/page';

const beside = (x: number, z: number): number => Math.min(...WAY.slice(1).map(([bx, bz], i) => { const [ax, az] = WAY[i]!, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t); }));
const within = (b: Solid, x: number, z: number, more: number): boolean => Math.abs(x - b.x) <= b.hx + more && Math.abs(z - b.z) <= b.hz + more;

test('one thing after the other comes down out of the dark, and none of them jumps on its way', () => {
  for (const i of WHAT.keys()) {
    const begins = FIRST + i * EVERY; expect(fallen(i, begins - .1)).toBeNull(); expect(fallen(i, begins + .01)!.y).toBeGreaterThan(NET.y + FROM - 6); expect(since(i, begins + long(i))).toBeCloseTo(0);
    let was = fallen(i, begins)!; for (let t = begins + 1 / 60; t < ALL; t += 1 / 60) { const p = fallen(i, t)!; expect(Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z), `${WHAT[i]![0]} at ${t.toFixed(2)}`).toBeLessThan(.45); was = p; }
  }
});
test('it lands in the net and stays in it, clear of what lies there already', () => {
  for (const [i, [x, z]] of FREE.entries()) { expect(x > NET.x0 + .4 && x < NET.x1 - .4 && z > NET.z0 + .4 && z < NET.z1 - .4).toBe(true); if (i < WHAT.length) { const p = fallen(i, ALL)!; expect(p.x).toBe(x); expect(p.z).toBe(z); expect(p.y).toBeCloseTo(high(x, z) + .03, 1); } }
  for (const [x, z] of BURNS) for (const [fx, fz] of FREE) expect(Math.hypot(x - fx, z - fz), `${x}, ${z}`).toBeGreaterThan(.55);
});
test('the net gives most under a case, and hangs still again', () => { const deepest = (i: number): number => { const from = FIRST + i * EVERY + long(i); let d = 0; for (let t = 0; t < 2; t += .02) d = Math.max(d, gives(from + t)); return d; }; expect(deepest(1)).toBeGreaterThan(deepest(0) * 3); expect(deepest(1)).toBeLessThan(.45); expect(Math.abs(gives(ALL))).toBeLessThan(.002); });
test('nobody bumps his head on it, however deep it hangs', () => { let low = 1e9; for (let x = NET.x0; x <= NET.x1; x += .2) for (let z = NET.z0; z <= NET.z1; z += .2) low = Math.min(low, NET.y + (high(x, z) - NET.y) * 1.45); expect(low - Y).toBeGreaterThan(2.1); });
test('it begins again only when all has come down and he is far away', () => {
  const f = new Falls(), at = (n: number): THREE.Vector3 => { const m = new THREE.Matrix4(); f.movers[n]!.at(0, m); return new THREE.Vector3().setFromMatrixPosition(m); }; for (let i = 0; i < ALL * 10 + 20; i++) f.puts(.1, 20); expect(at(1).y).toBeGreaterThan(Y);
  for (let i = 0; i < 600; i++) f.puts(.1, 60); expect(at(1).y).toBeGreaterThan(Y); f.puts(.1, 90); f.puts(.1, 90); expect(at(1).y).toBeLessThan(0); for (let i = 0; i < 300; i++) f.puts(.1, 90); expect(f.t).toBe(0);
});
test('each landing is heard once, and only from near', () => {
  let made = 0; const node = { connect: (n: unknown) => n, disconnect() { /* */ }, gain: { setValueAtTime() { /* */ }, linearRampToValueAtTime() { /* */ }, exponentialRampToValueAtTime() { /* */ } }, frequency: { setValueAtTime() { /* */ }, exponentialRampToValueAtTime() { /* */ } }, start() { made++; }, stop() { /* */ } }, ctx = { currentTime: 0, createOscillator: () => node, createGain: () => node } as unknown as AudioContext, was = PAGE.audio;
  PAGE.audio = { into: () => ({ ctx, to: node }) } as unknown as typeof PAGE.audio; for (const [x, times] of [[56, WHAT.length], [-20, 0]] as const) { made = 0; const f = new Falls(), h = hears({ hero: { pos: { x, y: Y, z: 84 } } } as unknown as Parameters<typeof hears>[0], f); for (let i = 0; i < ALL * 30; i++) { f.puts(1 / 30, 20); h.draw!(1 / 30); } expect(made).toBe(times * 4); } PAGE.audio = was;
});
test('what was found leaves the way free, and nobody stands in it', () => {
  for (const b of foundSolids()) for (let dx = -1; dx <= 1; dx += .25) for (let dz = -1; dz <= 1; dz += .25) expect(beside(b.x + b.hx * dx, b.z + b.hz * dz), `${b.x}, ${b.z}`).toBeGreaterThan(1.5);
  for (const { id, at, role } of people.stands) if (role !== 'sitter') expect(foundSolids().some((b) => within(b, at.x, at.z, .2)), id).toBe(false);
  for (const [x0, x1, z] of FACES) expect(beside((x0 + x1) / 2, z)).toBeGreaterThan(.6); for (const { x, back } of BAYS) expect(back - TABLE.z).toBeGreaterThan(1.5 - Math.abs(x) * 0);
});
test('net and things together stay small enough for a phone', () => { const f = new Falls(), n = f.movers.reduce((a, { shape }) => a + shape.triangles, 0); expect(n).toBeGreaterThan(5000); expect(n).toBeLessThan(90_000); expect(net().lamps.length).toBe(0); });
