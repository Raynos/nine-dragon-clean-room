// The street of the White Wards as mission 14 uses it (src/one/m14/ring.ts): nothing of its own stands in the way from the white door down to the breaker or where a guard waits,
// and she can be seen on her roof. The floor itself is the city's. The bags in the ward are in left-arm.test.ts.
import { describe, expect, it } from 'vitest';
import type { Solid } from '../../src/core/place';
import { AT, on } from '../../src/districts/white-wards/where';
import { solids } from '../../src/districts/white-wards/shapes';
import { RING14, ROOF } from '../../src/one/m14/ring';

const all = solids(), inside = (b: Solid, x: number, z: number, r = 0): boolean => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < b.hx + r && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < b.hz + r; };
/** something is in his way there, over his knees */
const wall = (x: number, y: number, z: number): boolean => all.some((b) => inside(b, x, z, 0.3) && b.y + b.hy > y + 0.65 && b.y - b.hy < y + 1.7);
describe('the ring', () => {
  it('has a free way from the white door down to the breaker', () => { for (let bay = 13; bay >= 0; bay--) for (const x of [-2, -1, 0, 1, 2]) { const p = on(bay, x, 0, 2.6); expect(wall(p[0], p[1] + 0.96, p[2]), `bay ${bay} at ${x}`).toBe(false); } });
  it('has nobody of the guards in a wall', () => { for (const [i, [bay]] of RING14.stand.entries()) { const p = on(bay, i % 2 ? -1.2 : -2.4, 0.05, i % 2 ? 1.6 : 3.1); expect(wall(...p), `${i}`).toBe(false); } });
});
describe('the last second', () => {
  it('has nothing but sky behind her as he sees her', () => {
    const p = on(ROOF.bay, 0, 0, 20.9 - ROOF.r), eye = on(6, -1.4, 1.7, 3.9), top = ROOF.top - AT.y;
    // (along the line from his eye through her head and her belt, from where she stands on)
    for (const up of [1, 1.6]) for (let k = 0.2; k < 1.8; k += 0.005) { const q = (i: 0 | 2): number => eye[i] + (p[i] - eye[i]) * k, y = eye[1] + (top + up - eye[1]) * k; expect(all.some((b) => inside(b, q(0), q(2)) && Math.abs(b.y - y) < b.hy), `${up} at ${k.toFixed(2)}`).toBe(false); }
  });
});
