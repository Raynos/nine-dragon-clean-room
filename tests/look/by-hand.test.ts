import { describe, expect, it } from 'vitest';
import { BY_HAND, handSolids, sizeOf, type Placed } from '../../src/look/street/by-hand';
import { HEAD, onWay, turnOf, type StreetPlan } from '../../src/look/street/plan';
import { withTheatre } from '../../src/look/street/terrace';
import { TERRACE, onDeck2, spot } from '../../src/look/street/where';
import { PLAN as STAIR } from '../../src/one/m3/stair';

const plan: StreetPlan = withTheatre({ id: TERRACE, seed: 5, way: [{ at: [175.38, 192, 64.3], free: 2.36 }, { at: [170.58, 192, 57.54], free: 6.68 }, { at: [166.35, 192, 50.31], free: 6.48 }, { at: [161.81, 192, 43.3], free: 5.25 }, { at: [157.32, 192, 36.17], free: 4.98 }],
  fronts: [{ id: 'house', left: [160.05, 35.56], right: [173.98, 50.6], foot: [192.56, 192.7], top: 242, deep: .62, doors: [] }] });
/** which pieces reach into the free way below his head, or stand before a door he can use. `pass`: on a wide terrace a thing may stand in it, if so many metres stay free on one side */
function wrong(plan: StreetPlan, list: readonly Placed[], pass = Infinity): string[] {
  return list.filter(({ name, at, turn }) => {
    const [w, h, d] = sizeOf(name), t = turn * Math.PI / 180, flat = name === 'opera-poster' || name === 'barber-pole', offs: number[] = []; let in_ = false, before = false;
    for (const a of [-1, 1]) for (const b of flat ? [0, 1] : [-.5, .5]) {
      const u = a * w / 2, v = b * d, x = at[0] + u * Math.cos(t) + v * Math.sin(t), z = at[2] - u * Math.sin(t) + v * Math.cos(t), q = onWay(plan.way, x, z); if (at[1] > q.y + HEAD || at[1] + h < q.y) continue;
      // (which side of the way it is on: the terrace's wall gives the sign)
      const i = plan.way.reduce((best, p, k) => (Math.hypot(p.at[0] - x, p.at[2] - z) < Math.hypot(plan.way[best]!.at[0] - x, plan.way[best]!.at[2] - z) ? k : best), 0), A = plan.way[Math.max(0, i - 1)]!.at, B = plan.way[Math.min(plan.way.length - 1, i + 1)]!.at, side = Math.sign((B[0] - A[0]) * (z - plan.way[i]!.at[2]) - (B[2] - A[2]) * (x - plan.way[i]!.at[0])) || 1;
      offs.push(q.off * side); if (q.off < q.free / 2 - .03) in_ = true;
      if (plan.fronts.some((f) => f.doors.some((e) => { if (!e.open && !e.through) return false; const r = turnOf(f) * Math.PI / 180, X = x - f.left[0] - Math.cos(r) * e.at, Z = z - f.left[1] + Math.sin(r) * e.at; return Math.abs(X * Math.cos(r) - Z * Math.sin(r)) < e.wide / 2 && Math.abs(X * Math.sin(r) + Z * Math.cos(r)) < 1; }))) before = true;
    }
    if (before) return true; if (!in_) return false; const half = onWay(plan.way, at[0], at[2]).free / 2; return Math.max(half - Math.max(...offs), Math.min(...offs) + half) < pass;
  }).map((q) => `${q.name} at ${q.at.map((n) => n.toFixed(1)).join(' ')}`);
}
describe('what a street gets by hand', () => {
  it('leaves the free way free, and a table in its middle would be told', () => {
    const list = BY_HAND[STAIR.id]!; expect(list.length).toBeGreaterThan(8); expect(wrong(STAIR, list)).toEqual([]); expect(wrong(STAIR, [{ name: 'round-table', at: [1, -7.82, 35], turn: 0 }])).toHaveLength(1);
  });
  it('leaves 3 m free on the terrace, and nothing before the red door; a cart in the middle would be told', () => {
    expect(wrong(plan, BY_HAND[TERRACE]!, 3)).toEqual([]); expect(wrong(plan, [{ name: 'noodle-cart', at: spot(10.4, 4.3), turn: 133 }, { name: 'drum', at: spot(16.3, .6), turn: 0 }], 3)).toHaveLength(2);
  });
  it('knows by name what falls with the deck of mission 6', () => { for (const q of BY_HAND[TERRACE]!) expect(`${q.name} ${q.deck ?? ''}`).toBe(`${q.name} ${onDeck2(q.at[0], q.at[2]) ? 'top2' : ''}`); expect(onDeck2(168, 54.3)).toBe(true); });
  it('stops feet only at what stands on the ground', () => { for (const [id, way] of [[STAIR.id, STAIR.way], [TERRACE, plan.way]] as const) { const all = handSolids(id); expect(all.length).toBeGreaterThan(1); for (const q of all) expect(q.y - q.hy - onWay(way, q.x, q.z).y).toBeCloseTo(0, 1); } expect(handSolids('nowhere')).toEqual([]); });
});
