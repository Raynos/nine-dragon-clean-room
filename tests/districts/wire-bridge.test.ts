// The wire bridge from Hum Street's stair to Red Door's: floor under every step, a railing along both sides, and the great truss's mast outside of them.
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { FRAMES, solids } from '../../src/districts/wire-bridge/plan';
import { BAY, CORNER, HALF, LONG, on, START, Y } from '../../src/districts/wire-bridge/where';

const ALL = solids(), inside = (b: Solid, x: number, y: number, z: number, more = 0): boolean => { const yaw = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z, c = Math.cos(yaw), s = Math.sin(yaw); return Math.abs(dx * c - dz * s) <= b.hx + more && Math.abs(dx * s + dz * c) <= b.hz + more && Math.abs(y - b.y) <= b.hy; };
const floor = (x: number, z: number): boolean => ALL.some((b) => b.tone === 'floor' && inside(b, x, Y - .05, z)), wall = (x: number, z: number, more = .06): boolean => ALL.some((b) => b.tone !== 'floor' && !b.edge && inside(b, x, Y + .7, z, more));
test('there is floor under every step, from street to street and on the balcony', () => {
  for (let z = START; z < CORNER[1]; z += .25) for (const a of [-1.5, 0, 1.5]) expect(floor(CORNER[0] + a, z) || z > CORNER[1] - 1, `${a} ${z}`).toBe(true);
  for (let s = .8; s < LONG; s += .25) for (const a of [-1.5, 0, 1.5]) { const [x, , z] = on(s, a); expect(floor(x, z), `${s} ${a}`).toBe(true); }
  for (let s = BAY.s0 + .1; s < BAY.s1; s += .25) for (let a = HALF; a < BAY.out; a += .25) { const [x, , z] = on(s, a); expect(floor(x, z), `${s} ${a}`).toBe(true); }
});
test('a railing runs along both sides and round the balcony, and nothing stands in the way between them', () => {
  for (let s = 1; s < LONG - .1; s += .1) { const bay = s > BAY.s0 && s < BAY.s1, [x, , z] = on(s, -HALF + .06), [u, , v] = on(s, bay ? BAY.out - .1 : HALF - .06); expect(wall(x, z), `cliff ${s}`).toBe(true); expect(wall(u, v), `gorge ${s}`).toBe(true); for (const a of [-.9, 0, .9]) { const [p, , q] = on(s, a); expect(wall(p, q, .3), `${s} ${a}`).toBe(false); } }
  for (let z = START + .1; z < CORNER[1] - .8; z += .1) for (const a of [-HALF + .06, HALF - .06]) expect(wall(CORNER[0] + a, z), `${a} ${z}`).toBe(true);
});
test('the mast of the great truss (117.5, -48.1; 2.4 m square) stands outside the railing, and no frame stands in it', () => {
  for (const x of [116.3, 118.7]) for (const z of [-49.3, -46.9]) expect((z - CORNER[1]) * .7501 - (x - CORNER[0]) * .6613).toBeLessThan(-HALF);
  for (const s of FRAMES) { const [x, , z] = on(s, -HALF - .14); expect(Math.abs(x - 117.5) < 1.25 && Math.abs(z + 48.1) < 1.25, `${s}`).toBe(false); }
});
