import { describe, expect, it } from 'vitest';
import { Block } from '../../src/look/kit/block';
import { dress } from '../../src/look/street/dress';
import { faults, onWay, turnOf, type StreetPlan } from '../../src/look/street/plan';
import { TERRACE, theatreOf, withTheatre } from '../../src/look/street/terrace';

/** the city's own terrace, its two ends left out */
const plan: StreetPlan = { id: TERRACE, seed: 5, way: [{ at: [175.38, 192, 64.3], free: 2.36 }, { at: [170.58, 192, 57.54], free: 6.68 }, { at: [166.35, 192, 50.31], free: 6.48 }, { at: [161.81, 192, 43.3], free: 5.25 }, { at: [157.32, 192, 36.17], free: 4.98 }],
  fronts: [{ id: 'house', left: [160.05, 35.56], right: [173.98, 50.6], foot: [192.56, 192.7], top: 242, deep: .62, doors: [] }] };
describe('the terrace before the Red Door Theatre', () => {
  it('has the red door where the block has it, 16.3 m along the wall, and hangs nothing round it', () => {
    const own = withTheatre(plan), f = own.fronts[0]!, d = f.doors[0]!; expect(faults(own)).toEqual([]); expect(d.at).toBeCloseTo(16.34, 1); expect(d.y).toBe(192.7);
    const t = turnOf(f) * Math.PI / 180; for (const q of dress(own).pieces.flatMap((p) => p.hung)) { const x = (q.at[0] - f.left[0]) * Math.cos(t) - (q.at[2] - f.left[1]) * Math.sin(t), out = (q.at[0] - f.left[0]) * Math.sin(t) + (q.at[2] - f.left[1]) * Math.cos(t); if (Math.abs(out) < .3 && q.part !== 'wire') expect(Math.abs(x - d.at)).toBeGreaterThan(3.4); }
  });
  it('leads up to it from the ground of the terrace, outside the free way at its foot', () => {
    const b = new Block(); theatreOf(withTheatre(plan))(b); const at = b.walls.build().attributes.position!; let low = Infinity; for (let i = 0; i < at.count; i++) low = Math.min(low, at.getY(i)); expect(low).toBeCloseTo(191.9, 1); expect(b.walls.lamps.length).toBeGreaterThan(3);
    for (let i = 0; i < at.count; i++) if (at.getY(i) < 193) { const q = onWay(plan.way, at.getX(i), at.getZ(i)); expect(q.off - q.free / 2).toBeGreaterThan(-.6); }
  });
  it('leaves every other street alone', () => { const other = { ...plan, id: 'another' }; expect(withTheatre(other)).toBe(other); const b = new Block(); theatreOf(other)(b); expect(b.triangles).toBe(0); });
});
