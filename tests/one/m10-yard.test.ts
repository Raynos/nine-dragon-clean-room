// What moves in the gate yard of mission 10: what hides him from her, for how long, and that it pushes him and never keeps him.
import { describe, expect, it } from 'vitest';
import { hides, WORKS, Yard } from '../../src/one/m10/works';
import { YARD } from '../../src/one/m10/gate';

const V = (x: number, z: number) => ({ x, y: 0, z }), run = (y: Yard, secs: number, him = V(0, 9), her = V(0, 2.3)) => { for (let i = 0; i < secs * 60; i++) y.tick(him, her); };
describe('the gate yard', () => {
  it('knows what stands between two people', () => { const r = { x0: -1, x1: 1, z0: 4, z1: 6 }; expect(hides(r, V(0, 0), V(0, 9))).toBe(true); expect(hides(r, V(0, 0), V(0, 3))).toBe(false); expect(hides(r, V(3, 0), V(3, 9))).toBe(false); });
  it('sends a pump through every forty seconds, and she makes room for it', () => { const y = new Yard(); let n = 0, was: number | null = null, room = false; for (let i = 0; i < 100 * 60; i++) { y.tick(); if (y.pump !== null && was === null) n++; was = y.pump; room ||= y.comes; } expect(n).toBe(3); expect(room).toBe(true); });
  it('hides him behind the third roller, and a moment longer', () => { const y = new Yard(), him = V(3.8, 8.4); y.runs = false; run(y, 1, him); expect(y.veiled).toBe(true); run(y, WORKS.late - 0.2, V(0, 6)); expect(y.veiled).toBe(true); run(y, 0.4, V(0, 6)); expect(y.veiled).toBe(false); });
  it('and longer behind a pump: he has to get right across to her left', () => { const y = new Yard(), him = V(1.95, 1), her = V(-2.86, 2.6); y.runs = false; y.drum = null; y.sends(1); y.tick(him, her); expect(y.veiled).toBe(true); y.pump = null; run(y, WORKS.past - 0.1, him, her); expect(y.veiled).toBe(true); run(y, 0.2, him, her); expect(y.veiled).toBe(false); expect(WORKS.past).toBeGreaterThan(WORKS.late + 0.5); });
  it('puts him beside a pump, not into it', () => { const y = new Yard(); y.sends(5); const by = y.out(V(1, 5))!; expect(y.out(V(1 + by.x, 5 + by.z))).toBe(null); });
  it('takes the third roller in, and brings the leaf down in twelve seconds', () => { const y = new Yard(); y.rolls = y.falls = true; expect(y.gap).toBeCloseTo(YARD.leaf.high + 0.1); run(y, WORKS.shuts + 0.1); expect(y.drum).toBe(null); expect(y.gap).toBeCloseTo(0); });
});
