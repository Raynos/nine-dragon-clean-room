import { describe, expect, it } from 'vitest';
import { STREET } from '../../src/look/catalogue/red-door';
import { BY_HAND, handSolids, type Placed } from '../../src/look/street/by-hand';
import { HEAD, onWay, turnOf, type StreetPlan } from '../../src/look/street/plan';
import { PLAN as STAIR } from '../../src/one/m3/stair';

/** which pieces reach into the free way below his head, or stand before a door he can use */
function wrong(plan: StreetPlan, list: readonly Placed[]): string[] {
  return list.filter(({ name, at, turn }) => {
    const [w, h, d] = STREET[name].size as [number, number, number], t = turn * Math.PI / 180, flat = name === 'opera-poster' || name === 'barber-pole';
    return [-1, 1].some((a) => (flat ? [0, 1] : [-.5, .5]).some((b) => { const u = a * w / 2, v = b * d, x = at[0] + u * Math.cos(t) + v * Math.sin(t), z = at[2] - u * Math.sin(t) + v * Math.cos(t), q = onWay(plan.way, x, z); if (at[1] > q.y + HEAD || at[1] + h < q.y) return false;
      return q.off < q.free / 2 - .03 || plan.fronts.some((f) => f.doors.some((e) => { if (!e.open) return false; const r = turnOf(f) * Math.PI / 180, X = x - f.left[0] - Math.cos(r) * e.at, Z = z - f.left[1] + Math.sin(r) * e.at; return Math.abs(X * Math.cos(r) - Z * Math.sin(r)) < e.wide / 2 && Math.abs(X * Math.sin(r) + Z * Math.cos(r)) < 1; })); }));
  }).map((q) => `${q.name} at ${q.at.join(' ')}`);
}
describe('what a street gets by hand', () => {
  it('leaves the free way free, and a table in its middle would be told', () => {
    const list = BY_HAND[STAIR.id]!; expect(list.length).toBeGreaterThan(8); expect(wrong(STAIR, list)).toEqual([]); expect(wrong(STAIR, [{ name: 'round-table', at: [1, -7.82, 35], turn: 0 }])).toHaveLength(1);
  });
  it('stops feet only at what stands on the ground', () => { const all = handSolids(STAIR.id); expect(all.length).toBeGreaterThan(1); for (const q of all) expect(q.y - q.hy - onWay(STAIR.way, q.x, q.z).y).toBeCloseTo(0, 1); expect(handSolids('nowhere')).toEqual([]); });
});
