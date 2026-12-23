// The ring of mission 14 (src/one/m14/ring.ts) and the bags in the ward (bags.ts): there is floor all the way from the white door down to the breaker, nobody
// stands in a wall, and a squeeze counts once a click and only near it.
import { describe, expect, it } from 'vitest';
import type { Solid } from '../../src/core/place';
import { on } from '../../src/districts/white-wards/where';
import { solids } from '../../src/districts/white-wards/shapes';
import { HUSH } from '../../src/kit/hush';
import { BAGS, Squeeze } from '../../src/one/m14/bags';
import { ground, RING14, ROOF } from '../../src/one/m14/ring';

const all = [...ground(), ...solids()], inside = (b: Solid, x: number, z: number, r = 0): boolean => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < b.hx + r && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < b.hz + r; };
/** the highest thing under his knees there, and whether something is in his way above them */
const feet = (x: number, y: number, z: number): number => Math.max(-99, ...all.filter((b) => inside(b, x, z) && b.y + b.hy < y + 0.6).map((b) => b.y + b.hy)), wall = (x: number, y: number, z: number): boolean => all.some((b) => inside(b, x, z, 0.3) && b.y + b.hy > y + 0.65 && b.y - b.hy < y + 1.7);
describe('the ring', () => {
  it('has floor and a free way from the white door down to the breaker', () => { for (let bay = 13; bay >= 0; bay--) for (const x of [-2, -1, 0, 1, 2]) { const p = on(bay, x, 0, 2.6); expect(Math.abs(feet(p[0], p[1], p[2]) - p[1]), `bay ${bay} at ${x}`).toBeLessThan(1); expect(wall(p[0], p[1] + 0.96, p[2]), `bay ${bay} at ${x}`).toBe(false); } });
  it('has nobody of the guards in a wall', () => { for (const [i, [bay]] of RING14.stand.entries()) { const p = on(bay, i % 2 ? -1.2 : -2.4, 0.05, i % 2 ? 1.6 : 3.1); expect(wall(...p), `${i}`).toBe(false); expect(Math.abs(feet(...p) - p[1])).toBeLessThan(0.3); } });
});
describe('the bags', () => {
  it('counts one squeeze a click, and none in between', () => {
    const s = new Squeeze(), dt = 1 / 60; let t = 0.6; for (let i = 0; i < 60 * 40 && !s.done; i++) { const was = t; t = (t + dt) % HUSH.every; s.tick(t, dt); if (t < was) { expect(s.press(t)).toBe(true); expect(s.press(t)).toBe(false); } } expect(s.n).toBe(BAGS.many);
    const c = new Squeeze(); for (let i = 0; i < 5; i++) { c.tick(1.2, dt); expect(c.press(1.2)).toBe(false); } expect(c.n).toBe(0);
  });
});
describe('the last second', () => {
  it('has a roof under her, and nothing but sky behind her as he sees her', () => {
    const p = on(ROOF.bay, 0, 0, 20.9 - ROOF.r), eye = on(6, -1.4, 1.7, 3.9); expect(Math.abs(feet(p[0], ROOF.top, p[2]) - ROOF.top)).toBeLessThan(0.1);
    // (along the line from his eye through her head and her belt, from where she stands on)
    for (const up of [1, 1.6]) for (let k = 0.2; k < 1.8; k += 0.005) { const q = (i: 0 | 2): number => eye[i] + (p[i] - eye[i]) * k, y = eye[1] + (ROOF.top + up - eye[1]) * k; expect(all.some((b) => inside(b, q(0), q(2)) && Math.abs(b.y - y) < b.hy), `${up} at ${k.toFixed(2)}`).toBe(false); }
  });
});
