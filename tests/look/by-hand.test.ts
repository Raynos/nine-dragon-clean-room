import { describe, expect, it } from 'vitest';
import { BY_HAND, handSolids, sizeOf, type Placed } from '../../src/look/street/by-hand';
import { HEAD, faults, onWay, turnOf, type StreetPlan } from '../../src/look/street/plan';
import { withTheatre } from '../../src/look/street/terrace';
import { LANE, TERRACE, inLane, onDeck2, spot } from '../../src/look/street/where';
import { PLAN as STAIR } from '../../src/look/terrace/stair';

const plan: StreetPlan = withTheatre({ id: TERRACE, seed: 5, way: [{ at: [175.38, 192, 64.3], free: 2.36 }, { at: [170.58, 192, 57.54], free: 6.68 }, { at: [166.35, 192, 50.31], free: 6.48 }, { at: [161.81, 192, 43.3], free: 5.25 }, { at: [157.32, 192, 36.17], free: 4.98 }],
  fronts: [{ id: 'house', left: [160.05, 35.56], right: [173.98, 50.6], foot: [192.56, 192.7], top: 242, deep: .62, doors: [] }] });
/** which pieces reach into the free way below his head, or stand before a door he can use. `pass`: on a wide terrace a thing may stand in it, if so many metres stay free on one side */
function wrong(plan: StreetPlan, list: readonly Placed[], pass = Infinity): string[] {
  return list.filter((q) => !q.name.endsWith('-front') /* (a whole shop fills the hole made for it) */).filter(({ name, at, turn }) => {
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
const lane = { id: LANE, seed: 87623, way: [{at: [170.18, 192.0, 19.8], free: 3.15}, {at: [169.27, 192.0, 17.78], free: 1.98}, {at: [161.66, 192.0, 3.8], free: 1.98}, {at: [155.64, 192.0, -6.31], free: 3.15}], fronts: [{id: '15.441', left: [168.66, 20.71], right: [167.53, 18.82], foot: [192.0, 192.0], top: 223.0, deep: 14.0, doors: []}, {id: '15.442', left: [167.53, 18.82], right: [159.38, 5.16], foot: [192.0, 192.0], top: 223.0, deep: 14.0, doors: [{id: '15.442.door0', at: 7.95, y: 192.0, wide: 1.2, high: 2.5, open: false}], ground: 'shops'}, {id: '15.443', left: [159.38, 5.16], right: [153.36, -4.95], foot: [192.0, 192.0], top: 223.0, deep: 6.4, doors: []}] } as unknown as StreetPlan;
/** two walkways of the Red Door in the open, as the city's list has them */
const walks = [{id: '15.s127', seed: 5804, way: [{at: [52.2, 211.0, -0.7], free: 2.56}, {at: [95.0, 211.0, -0.7], free: 7.97}, {at: [138.47, 211.0, -21.62], free: 7.97}], fronts: [{kind: 'rail', left: [69.16, 3.55], right: [52.4, 3.05], foot: [211.0, 211.0], top: 211.0, deep: 0.0, doors: [], id: '15.121'}, {kind: 'rail', left: [94.8, 3.55], right: [71.13, 3.55], foot: [211.0, 211.0], top: 211.0, deep: 0.0, doors: [], id: '15.122'}, {kind: 'rail', left: [52.4, -4.7], right: [90.86, -4.7], foot: [211.0, 211.0], top: 211.0, deep: 0.0, doors: [], id: '15.123'}, {kind: 'rail', left: [92.83, -4.7], right: [94.8, -5.2], foot: [211.0, 211.0], top: 211.0, deep: 0.0, doors: [], id: '15.124'}, {kind: 'rail', left: [140.02, -17.93], right: [97.02, 3.04], foot: [211.0, 211.0], top: 211.0, deep: 0.0, doors: [], id: '15.125'}, {kind: 'rail', left: [97.94, -6.55], right: [135.66, -24.71], foot: [211.0, 211.0], top: 211.0, deep: 0.0, doors: [], id: '15.126'}]}, {id: '15.s135', seed: 69156, way: [{at: [52.8, 140.0, -0.65], free: 1.82}, {at: [95.01, 140.0, -0.65], free: 4.99}, {at: [112.99, 140.0, -6.67], free: 4.99}], fronts: [{kind: 'rail', left: [94.81, 2.6], right: [53.0, 2.6], foot: [140.0, 140.0], top: 140.0, deep: 0.0, doors: [], id: '15.128'}, {kind: 'rail', left: [53.0, -4.15], right: [69.92, -4.15], foot: [140.0, 140.0], top: 140.0, deep: 0.0, doors: [], id: '15.129'}, {kind: 'rail', left: [71.91, -4.15], right: [90.83, -4.15], foot: [140.0, 140.0], top: 140.0, deep: 0.0, doors: [], id: '15.130'}, {kind: 'rail', left: [92.82, -4.15], right: [94.81, -4.15], foot: [140.0, 140.0], top: 140.0, deep: 0.0, doors: [], id: '15.131'}, {kind: 'rail', left: [113.91, -3.29], right: [95.99, 1.66], foot: [140.0, 140.0], top: 140.0, deep: 0.0, doors: [], id: '15.132'}, {kind: 'rail', left: [94.09, -4.03], right: [96.95, -4.73], foot: [140.0, 140.0], top: 140.0, deep: 0.0, doors: [], id: '15.133'}, {kind: 'rail', left: [98.72, -5.58], right: [111.61, -10.16], foot: [140.0, 140.0], top: 140.0, deep: 0.0, doors: [], id: '15.134'}]}] as unknown as StreetPlan[];
describe('what a street gets by hand', () => {
  it('leaves 2 m free on the walkways, or all of the free way, and a tank in the middle would be told', () => {
    for (const w of walks) { expect(faults(w)).toEqual([]); expect(wrong(w, BY_HAND[w.id]!, 2)).toEqual([]); expect(wrong(w, [{ name: 'water-tank', at: [60, w.way[0]!.at[1], -.7], turn: 90 }], 2)).toHaveLength(1); }
  });
  it('leaves the lane behind the neighbour free, and a sofa across it would be told', () => {
    expect(wrong(lane, BY_HAND[LANE]!)).toEqual([]); expect(wrong(lane, [{ name: 'sofa', at: inLane(12, 1.6), turn: 0 }])).toHaveLength(1);
    // nothing stands in the wall either
    for (const { name, at, turn } of BY_HAND[LANE]!) { const [w, , d] = sizeOf(name), t = (turn - 120.82) * Math.PI / 180, [x0, , z0] = inLane(0, 0), q = (at[0] - x0) * .8588 - (at[2] - z0) * .5123; expect(q - Math.abs(Math.sin(t)) * w / 2 - Math.abs(Math.cos(t)) * d / 2, name).toBeGreaterThan(-.02); }
  });
  it('leaves the free way free, and a table in its middle would be told', () => {
    const list = BY_HAND[STAIR.id]!; expect(list.length).toBeGreaterThan(8); /* (the lane is 7.6 m wide: what stands by its walls may take from that as long as 6 m stay) */ expect(wrong(STAIR, list, 6)).toEqual([]); expect(wrong(STAIR, [{ name: 'round-table', at: [1, -7.82, 35], turn: 0 }], 6)).toHaveLength(1);
  });
  it('leaves 3 m free on the terrace, and nothing before the red door; a cart in the middle would be told', () => {
    expect(wrong(plan, BY_HAND[TERRACE]!, 3)).toEqual([]); expect(wrong(plan, [{ name: 'noodle-cart', at: spot(10.4, 4.3), turn: 133 }, { name: 'drum', at: spot(16.3, .6), turn: 0 }], 3)).toHaveLength(2);
  });
  it('knows by name what falls with the deck of mission 6', () => { for (const q of BY_HAND[TERRACE]!) expect(`${q.name} ${q.deck ?? ''}`).toBe(`${q.name} ${onDeck2(q.at[0], q.at[2]) ? 'top2' : ''}`); expect(onDeck2(168, 54.3)).toBe(true); });
  it('stops feet only at what stands on the ground', () => { for (const [id, way] of [[STAIR.id, STAIR.way], [TERRACE, plan.way]] as const) { const all = handSolids(id); expect(all.length).toBeGreaterThan(1); for (const q of all) expect(q.y - q.hy - onWay(way, q.x, q.z).y).toBeCloseTo(0, 1); } expect(handSolids('nowhere')).toEqual([]); });
});
