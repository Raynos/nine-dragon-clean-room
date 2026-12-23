import { describe, expect, it } from 'vitest';
import { Pole } from '../../src/life/porter';
import { M } from '../../src/metrics';

const LOAD = { each: 4, lost: 2, word: 'Fish' }, DT = 1 / 60;
/** goes at these speeds one after the other, [m/s, rad, s], and gets from one to the next as `slow` as he does it (s) */
function goes(way: readonly (readonly [speed: number, facing: number, secs: number])[], slow: number): Pole {
  const p = new Pole(LOAD), at = { x: 0, y: 0, z: 0 }; let v = 0, f = way[0]![1];
  for (const [speed, facing, secs] of way) { const v0 = v, f0 = f; for (let t = 0; t < secs; t += DT) { const k = Math.min(1, t / slow); v = v0 + (speed - v0) * k; f = f0 + (facing - f0) * k; at.x += Math.sin(f) * v * DT; at.z += Math.cos(f) * v * DT; p.tick(DT, at, f); } }
  return p;
}
const RUN = M.runSpeed * 0.87, HALF = Math.PI / 2;

describe('a pole with a basket on each end', () => {
  it('keeps all of it for one who starts, runs, turns and stops with care', () => { expect(goes([[RUN, 0, 3], [RUN * 0.6, 0, 1], [RUN * 0.6, HALF, 2], [RUN, HALF, 2], [0, HALF, 2]], 0.8).left).toBe(8); });
  it('loses some for one who turns on his heel at a run', () => { const p = goes([[RUN, 0, 2], [RUN, Math.PI, 1.5], [RUN, 0, 1.5]], 0.15); expect(p.left).toBeLessThan(8); expect(p.left).toBeGreaterThan(0); });
  it('hangs still again after a while, and loses nothing when he is put elsewhere', () => {
    const p = goes([[RUN, 0, 2], [0, 0, 12]], 0.4), left = p.left; expect(p.swing).toBeLessThan(0.05); p.tick(DT, { x: 80, y: 3, z: -40 }, 2); for (let i = 0; i < 60; i++) p.tick(DT, { x: 80, y: 3, z: -40 }, 2); expect(p.left).toBe(left);
  });
});
