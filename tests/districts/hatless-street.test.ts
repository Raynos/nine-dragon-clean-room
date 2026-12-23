// The hat street: it can be dressed, lit and out; its floor is where its numbers say, and the thief's way over the roofs runs clear of the chimneys.
import { describe, expect, it } from 'vitest';
import { faults } from '../../src/look/street/plan';
import { OUT, PLAN } from '../../src/districts/hatless-street/plan';
import { BACK, DOORS, END, FIRST, HALF, STACKS, ground, local, nailAt, solids, spot } from '../../src/districts/hatless-street/where';
import { RUNS, under } from '../../src/one/stories/hatless-street/what-a-hat-is-for';
import { shapes } from '../../src/districts/hatless-street/shapes';

/** the highest floor of its bodies there, no higher than `most` over the deck */
const floorAt = (s: number, t: number, most: number): number => { const [x, y, z] = spot(s, t); return Math.max(...solids().filter((b) => !b.edge).map((b) => { const a = 2 * Math.atan2(b.rot?.y ?? 0, b.rot?.w ?? 1), dx = x - b.x, dz = z - b.z, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a), top = b.y + b.hy - y; return Math.abs(u) <= b.hx + 1e-4 && Math.abs(v) <= b.hz + 1e-4 && top <= most ? top : -99; })); };

describe('the hat street', () => {
  it('can be dressed as it is and without power', () => { for (const plan of [PLAN, OUT]) expect(faults(plan)).toEqual([]); });
  it('draws', () => { const s = shapes({ phone: false }); expect(s.lamps.length).toBeGreaterThan(5); expect(s.lamps.length).toBeLessThan(40); });
  it('has a floor all the way up, as high as its numbers say', () => { for (let s = FIRST + .05; s < END - .1; s += .23) for (const t of [-1.8, 0, 1.8]) expect(floorAt(s, t, ground(s) + .01), `at ${s.toFixed(2)}`).toBeCloseTo(ground(s), 2); });
  it('has ten doors with a nail each, over the street', () => { expect(DOORS).toHaveLength(10); for (let n = 0; n < 10; n++) { const [x, , z] = nailAt(n), p = local(x, z); expect(Math.abs(p.t)).toBeLessThan(HALF); expect(p.s).toBeLessThan(END); } });
  it('lets the thief run where there is a floor, and no chimney', () => {
    for (let i = 0; i + 1 < RUNS.length; i++) for (let k = 0; k <= 1; k += .05) {
      const a = RUNS[i]!, b = RUNS[i + 1]!, s = a[0] + (b[0] - a[0]) * k, t = a[1] + (b[1] - a[1]) * k, y = under(s, t); expect(Math.abs(t)).toBeLessThan(BACK - .3);
      expect(Math.abs(floorAt(s, t, y + .55) - y), `at ${s.toFixed(1)}, ${t.toFixed(1)}`).toBeLessThan(.6); for (const [x, z, hs, ht] of STACKS) expect(Math.max(Math.abs(s - x) - hs, Math.abs(t - z) - ht), `chimney at ${x}`).toBeGreaterThan(.3);
    }
  });
});
