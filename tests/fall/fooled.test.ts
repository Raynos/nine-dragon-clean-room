// A reviewer fooled the PLANNING tester with 35 cases (docs/research/v2-for-real/big/TESTER-FAULTS.md). Each one that could fool the
// game's own check too is a test here, under that file's number. The rest, and why they cannot arise:
//   10, 11, 12  push of fill on a wall: no wall is credited with holding fill, so none can be credited wrongly (see 13)
//   21          pull of a stay on its anchor: the plan has no ties. An arch's push on its seat is judged with the arches (B4b)
//   23          how far rubble falls: that is the running collapse (B10a), not the check
//   27          a block leaning on a stout house: the plan has no word for leaning, and sideways touch never counts as support
//   29          mistakes in that tester's own paper
//   1, 2        rock never breaks: here rock is one solid height field with nothing under it to break into. Halls cut in it are
//               B4b's, and their roofs and pillars are judged there (halls.test.ts)
import { describe, expect, it } from 'vitest';
import { settle, solve } from '../../src/fall/graph';
import { MATS, SPARE, WIND } from '../../src/fall/materials';
import { steady, tips } from '../../src/fall/steady';
import { compile } from '../../src/plan/compile';
import type { Plan, Void } from '../../src/plan/plan';
import { good, house, lane, plan, rules, stepping, why, widening } from './plans';

const verdict = (p: Plan): string => { const r = [...new Set(rules(p))].sort(); return r.length ? r.join(' ') : 'stands'; };
/** a pencil: 7 x 7 m, 90 m tall */
const pencil = (id = 'pencil') => house({ id, foot: [0, 0, 7, 7], bay: 7, storeys: 26 });

describe('ground', () => {
  const on = (earth: Plan['earth'], storeys = 20): string => verdict(plan({ earth, buildings: [house({ id: 'tower', storeys })] }));
  it('3: a thin skin of rock does not cure the fill under it', () => {
    expect(on(() => [{ is: 'rock', deep: 100 }])).toBe('stands'); expect(on(() => [{ is: 'fill', deep: 40 }, { is: 'rock', deep: 100 }])).toContain('ground');
    expect(on(() => [{ is: 'rock', deep: .1 }, { is: 'fill', deep: 40 }, { is: 'rock', deep: 100 }])).toContain('ground');
  });
  it('9: a raft in one block presses as hard on its edge as the same raft in sixteen', () => {
    const on9 = (bay: number, storeys: number) => plan({ earth: () => [{ is: 'soil', deep: 100 }], buildings: [house({ id: 'slim', foot: [0, 0, 9, 9], bay, storeys })] });
    for (const storeys of [3, 6, 9, 12, 15, 18]) expect(verdict(on9(9, storeys)), `${storeys} storeys`).toBe(verdict(on9(2.25, storeys))); expect(verdict(on9(9, 3))).toBe('stands'); expect(verdict(on9(9, 12))).not.toBe('stands');
  });
  it('14: nothing can be bolted to soil', () => {
    const p = (earth: Plan['earth']): Plan => plan({ earth, buildings: [house({ id: 'needle', foot: [0, 0, 12.6, 12.6], bay: 6.3, storeys: 30, mat: 'walled', sunk: 12 })] });
    expect(verdict(p(undefined))).toBe('stands'); expect(rules(p(() => [{ is: 'soil', deep: 50 }]))).toContain('earth');
  });
  // the ground drops 30 m at x = 0
  const face = (fall: (d: number) => number, turn = 0) => (x: number, z: number): number => 60 - fall(x * Math.cos(turn) + z * Math.sin(turn));
  const beside = (ground: Plan['ground'], is: 'soil' | 'fill' = 'fill'): string => verdict(plan({ ground, earth: () => [{ is, deep: 100 }], buildings: [house({ id: 'hut', foot: [-14, 0, -4, 10], storeys: 1 })] }));
  it('13: an upright face of fill is refused, square to the map or turned one degree', () => { for (const deg of [0, 1, 17, 45]) expect(beside(face((d) => d > 0 ? 30 : 0, deg * Math.PI / 180)), `${deg} degrees`).toContain('earth'); });
  it('13: and cut into small steps', () => { expect(beside(face((d) => Math.max(0, Math.min(30, 1.4 * Math.ceil(d / .1)))))).toContain('earth'); });
  it('13: and where it only shows through a 5 m gap', () => { expect(beside((x, z) => x > 0 && z > 2 && z < 7 ? 50 : 60)).toContain('earth'); });
  it('13: a house in front of it does not hold it up', () => { const p = plan({ ground: (x) => x > 0 ? 0 : 20, earth: () => [{ is: 'fill', deep: 100 }], streets: [{ id: 'top lane', line: [[-3, -20], [-3, 40]], wide: 4, on: 'ground' }], buildings: [house({ id: 'wall', foot: [.1, -20, 5.1, 40], storeys: 6 })] }); expect(rules(p)).toContain('earth'); });
  it('25: a natural slope of 30 degrees stands, however it is stepped', () => { for (const step of [0, 1.4, 2]) expect(beside(face((d) => { const y = Math.max(0, Math.min(12, d * Math.tan(Math.PI / 6))); return step ? step * Math.floor(y / step) : y; }), 'soil'), `${step} m steps`).toBe('stands'); });
});

describe('where and how it is drawn changes nothing', () => {
  it('4: the same bridge stands at every height, or falls at every height', () => {
    const at = (s: number, long: number): string => verdict(plan({ buildings: [house({ id: 'a', storeys: 9 }), house({ id: 'b', foot: [20 + long, 0, 40 + long, 20], storeys: 9 })], spans: [{ id: 'deck', from: `a@${s}`, to: `b@${s}`, line: [[20, 10], [20 + long, 10]], wide: 4, mat: 'concrete' }] }));
    for (let s = 1; s <= 9; s++) { expect(at(s, 14), `storey ${s}`).toBe('stands'); expect(at(s, 18), `storey ${s}`).toBe('reach'); }
  });
  it('4: and wherever on the map it is, and however it is turned', () => {
    const moved = (p: Plan, dx: number, dz: number, turn: number): Plan => { const q = structuredClone(p.buildings); for (const b of q) { const mx = (b.foot[0] + b.foot[2]) / 2, mz = (b.foot[1] + b.foot[3]) / 2, a = turn * Math.PI / 180, x = mx * Math.cos(a) + mz * Math.sin(a) + dx, z = mz * Math.cos(a) - mx * Math.sin(a) + dz; b.foot = [b.foot[0] - mx + x, b.foot[1] - mz + z, b.foot[2] - mx + x, b.foot[3] - mz + z]; b.turn = turn; } return { ...p, buildings: q }; };
    for (const p of [stepping(), stepping('concrete', 2.5, 2), widening(), good['a house on a roof'](), plan({ buildings: [pencil()] })]) for (const [dx, dz, t] of [[0, 0, 0], [3.3, -7.7, 0], [101.13, 55.5, 0], [0, 0, 1], [12, 9, 30], [0, 0, 45]]) expect(verdict(moved(p, dx, dz, t)), `${dx}, ${dz}, ${t} degrees`).toBe(verdict(p));
  });
  it('4: a corner over a corner is judged by the corner that hangs', () => { const p = plan({ buildings: [house({ id: 'low' }), house({ id: 'turned', foot: [15, 15, 20, 20], bay: 5, turn: 45, on: 'roof:low', storeys: 1, mat: 'brick' })] }); expect(rules(p)).toContain('reach'); });
  it('22: one house drawn four times is not four houses', () => {
    const heavy = house({ id: 'h0', storeys: 4, mat: 'brick' }), top = house({ id: 'top', on: 'roof:h0', storeys: 3, mat: 'brick' }); expect(rules(plan({ buildings: [heavy, top] }))).toContain('load');
    expect(rules(plan({ buildings: [0, 1, 2, 3].map((i) => ({ ...heavy, id: `h${i}` })) }))).toContain('shared'); expect(rules(plan({ buildings: [heavy, heavy] }))).toContain('name');
    const road = good['stacked flyover'](); road.spans[0].piers = { at: [40, 40, 40, 40], on: 'ground' }; expect(rules(road)).toContain('shared');
  });
  it('numbers that are not numbers do not slip through', () => { for (const v of [NaN, Infinity]) { expect(rules(plan({ buildings: [house({ id: 'h', storeys: v })] }))).toContain('number'); expect(rules(plan({ buildings: [house({ id: 'h', foot: [0, 0, v, 20] })] }))).toContain('number'); } expect(rules(plan({ buildings: [house({ id: 'h', storeys: 2.5 })] }))).toContain('size'); });
});

describe('a name hides nothing', () => {
  it('5: a pencil tower that shares its name with a low house 80 m away is still a pencil', () => {
    expect(rules(plan({ buildings: [pencil()] }))).toEqual(expect.arrayContaining(['slim', 'tips']));
    const voids: Void[] = [{ bays: [1, 0, 12, 1], from: 0, to: 26, why: 'a gap' }, { bays: [12, 0, 14, 1], from: 2, to: 26, why: 'the low house' }], p = plan({ buildings: [house({ id: 'both', foot: [0, 0, 98, 7], bay: 7, storeys: 26, voids })] });
    expect(rules(p)).toEqual(expect.arrayContaining(['slim', 'tips']));
  });
  it('5: nor does a wide podium under it, or a floor that ties it at the top only', () => {
    expect(rules(plan({ buildings: [house({ id: 'podium', foot: [-20, -20, 20, 20], storeys: 3 }), { ...pencil(), on: 'roof:podium' }] }))).toContain('slim');
    expect(rules(plan({ buildings: [house({ id: 'legs', foot: [0, 0, 15, 5], storeys: 20, voids: [{ bays: [1, 0, 2, 1], from: 0, to: 19, why: 'between the legs' }] })] }))).toContain('slim');
    expect(rules(plan({ buildings: [house({ id: 'hall', foot: [0, 0, 15, 15], storeys: 16, voids: [[0, 0, 1, 1]].flatMap(() => [{ bays: [1, 0, 2, 1], from: 0, to: 15, why: 'round the post' }, { bays: [0, 1, 1, 2], from: 0, to: 15, why: 'round the post' }, { bays: [2, 1, 3, 2], from: 0, to: 15, why: 'round the post' }, { bays: [1, 2, 2, 3], from: 0, to: 15, why: 'round the post' }] as Void[]) })] }))).toContain('slim');
  });
  it('6: neighbours give no shelter, so losing them changes nothing', () => {
    const near = [house({ id: 'l', foot: [-21, 0, -1, 20], storeys: 24 }), house({ id: 'r', foot: [11, 0, 31, 20], storeys: 24 })], block = house({ id: 'block', foot: [0, 0, 10, 20], storeys: 22 });
    for (const storeys of [8, 14, 22]) expect(verdict(plan({ buildings: [...near, { ...block, storeys }] })), `${storeys}`).toBe(verdict(plan({ buildings: [{ ...block, storeys }] })));
    expect(verdict(plan({ buildings: [...near, block] }))).toBe('tips');
    const { graph: g } = compile(plan({ buildings: [...near, { ...block, storeys: 8 }] })), f = settle(g, Uint8Array.from(g.pieces, (p) => p.owner !== 'block' && p.s === 0 ? 1 : 0), { tips }); expect(g.owners.get('block')!.every((i) => f.state.stands[i])).toBe(true); expect(g.owners.get('l')!.some((i) => f.state.stands[i])).toBe(false);
  });
});

describe('no piece is too big, too thin or too weak to be asked', () => {
  it('7: a floor in one 96 m block, a sheet for a storey, a sheet for a deck', () => {
    expect(rules(plan({ buildings: [house({ id: 'flats', foot: [0, 0, 96, 96], bay: 96 })] }))).toContain('size'); expect(rules(plan({ buildings: [house({ id: 'sheet', storey: .05 })] }))).toContain('size');
    const p = good['train through a tower'](); p.spans[0].deep = .05; expect(rules(p)).toContain('reach');
  });
  it('8: a concrete block crushes the timber house it stands on, however it is cut', () => { for (const bay of [2.5, 5]) expect(rules(plan({ buildings: [house({ id: 'timber', mat: 'timber', storeys: 1, bay }), house({ id: 'block', on: 'roof:timber', storeys: 10, bay })] }))).toContain('load'); });
  it('27: a house on a sliver of its host is not on it', () => { for (const on of [.11, .3, 1]) expect(rules(plan({ buildings: [house({ id: 'low' }), house({ id: 'clings', foot: [20 - on, 0, 25 - on, 20], on: 'roof:low', storeys: 1 })] })), `${on} m`).toContain('reach'); });
  it('20: a slim post on the middle of a slab goes through it; over a column it does not', () => {
    const p = (x: number): Plan => plan({ buildings: [house({ id: 'low', foot: [0, 0, 60, 20], storeys: 2 }), house({ id: 'a', foot: [0, 0, 20, 20], on: 'roof:low', storeys: 2 }), house({ id: 'b', foot: [45, 0, 60, 20], on: 'roof:low', storeys: 2 })], spans: [{ id: 'deck', from: 'a@1', to: 'b@1', line: [[20, 12.5], [45, 12.5]], wide: 4.5, mat: 'concrete', piers: { at: [x], on: 'roof:low', wide: .32, across: .5, mat: 'steel' } }] });
    expect(why(compile(p(12.5)))).toBe(''); expect(rules(p(10))).toContain('post');
  });
  it('26: a real slim tower stands, if its foot is sunk in rock as the real one is', () => {
    const p = (sunk?: number): Plan => plan({ buildings: [house({ id: 'highcliff', foot: [0, 0, 12.6, 40], bay: 6.3, storeys: 72, mat: 'walled', sunk })] }); expect(why(compile(p(20)))).toBe(''); expect(rules(p())).toEqual(expect.arrayContaining(['slim', 'tips']));
  });
});

describe('bridges', () => {
  const two = (line: [[number, number], [number, number]], piers?: Plan['spans'][0]['piers'], ground = 0): Plan => plan({ ground: (x) => x > 21 && x < 49 ? -ground + 100 : 100, buildings: [house({ id: 'a', foot: [0, 0, 20, 20] }), house({ id: 'b', foot: [50, 0, 70, 20] })], spans: [{ id: 'deck', from: 'a@2', to: 'b@2', line, wide: 4, mat: piers ? 'concrete' : 'steel', piers }] });
  it('16: a bridge 0.22 m short of its walls is refused', () => { expect(verdict(two([[20, 10], [50, 10]]))).toBe('stands'); expect(verdict(two([[20.05, 10], [49.95, 10]]))).toBe('stands'); expect(rules(two([[20.22, 10], [49.78, 10]]))).toContain('end'); });
  it('16: so is one that passes beside them, or hangs off their corner', () => { expect(rules(two([[20, 60], [50, 60]]))).toContain('end'); expect(rules(two([[20, 21], [50, 21]]))).toContain('end'); expect(rules(two([[20, 19.5], [50, 19.5]]))).toContain('end'); });
  it('16: a street beside its roof is refused too', () => { const p = good['roof street'](); p.streets[1].line = [[-20, 12], [20, 12]]; expect(rules(p)).toContain('air'); p.streets[1].line = [[-20, 0], [26, 0]]; expect(rules(p)).toContain('air'); });
  it('15: it falls as soon as the wall at either end goes', () => { for (const gone of ['a', 'b']) { const { graph: g } = compile(two([[20, 10], [50, 10]])), f = settle(g, Uint8Array.from(g.pieces, (p) => p.owner === gone && p.s === 0 ? 1 : 0), { tips }); expect(g.owners.get('deck')!.filter((i) => f.state.stands[i]).length).toBeLessThan(2); expect(g.owners.get(gone === 'a' ? 'b' : 'a')!.every((i) => f.state.stands[i])).toBe(true); } });
  it('17: a 30 m deck balanced on one pier falls when its ends are gone', () => { const { graph: g, faults } = compile(two([[20, 10], [50, 10]], { at: [15], on: 'ground' })); expect(faults).toEqual([]); const f = settle(g, Uint8Array.from(g.pieces, (p) => (p.owner === 'a' || p.owner === 'b') ? 1 : 0), { tips }); expect(g.owners.get('deck')!.filter((i) => g.pieces[i].kind === 'deck' && f.state.stands[i]).length).toBeLessThan(2); });
  it('17: and a deck may not hang past the sides of its piers', () => { const p = two([[20, 10], [50, 10]], { at: [15], on: 'ground', wide: 2, across: 2 }); p.spans[0].wide = 9; expect(rules(p)).toContain('reach'); });
  it('18: a post buckles by its whole length, in one block or stacked', () => {
    const tall = (deep: number, wide: number): string => verdict(two([[20, 10], [50, 10]], { every: 10, on: 'ground', wide }, deep)); expect(tall(10, 1)).toBe('stands'); expect(tall(60, 1)).toContain('post'); expect(tall(60, 3)).toBe('stands');
    const stack = good['stacked flyover'](); for (const s of stack.spans) s.piers = { ...s.piers!, wide: .45, across: 5.5 }; expect(rules(stack)).toContain('post'); // 9.5 m each is 21 to 1, 20 m together is over 40
  });
  it('19: a sound thin post is not condemned', () => { const p = two([[20, 10], [50, 10]], { every: 10, on: 'ground', wide: .3, across: 1, mat: 'steel' }); expect(why(compile(p))).toBe(''); });
});

describe('the end of a fall', () => {
  it('24: is followed to its end, not for sixty rounds', () => {
    // under these rules a zip soon runs out of span, so something else has to keep it going: a wind that takes one bay a round
    const { graph: g } = compile(good['an honest tower']()), n = g.pieces.length, one = (_: unknown, st: { stands: Uint8Array }): number[] => { const i = st.stands.lastIndexOf(1); return i < 0 ? [] : [i]; };
    const f = settle(g, new Uint8Array(n), { tips: one }); expect(f.rounds.length).toBe(n + 1); expect(f.dead.every((d) => d === 1)).toBe(true);
    // and a zip that does run ends with nothing overloaded and nothing in the air
    const row = compile(plan({ buildings: [house({ id: 'row', foot: [0, 0, 500, 5], storeys: 2 })] })).graph, st = solve(row, new Uint8Array(row.pieces.length)); row.pieces.forEach((_, i) => { row.cap[i] = st.load[i] * 1.2; });
    const z = settle(row, Uint8Array.from(row.pieces, (p) => p.id === 'row/0/50,0' ? 1 : 0)); expect(z.rounds.length).toBeGreaterThan(2); expect(z.state.over).toEqual([]); expect(row.pieces.every((_, i) => z.state.stands[i] || z.dead[i])).toBe(true);
  });
  it('28: a blast changes no load: the same wind, the same crowd, the same answer', () => {
    const { graph: g } = compile(good['tower, two lobbies']()), none = new Uint8Array(g.pieces.length), a = solve(g, none), b = settle(g, none, { tips }); expect(b.rounds.length).toBe(1); expect(b.state.load).toEqual(a.load); expect(steady(g, a, false)).toEqual([]); expect(WIND).toBe(.48);
  });
  it('30: what a sudden loss adds is inside the spare strength, the same for every kind of building', () => { expect(SPARE).toBe(2); expect(Object.values(MATS).every((m) => !('spare' in m))).toBe(true); });
  it('a tower that loses the feet on one side goes over, though every piece still has something under it', () => {
    const { graph: g } = compile(plan({ buildings: [house({ id: 't', foot: [0, 0, 20, 20], storeys: 12, spare: 3 })] })), gone = Uint8Array.from(g.pieces, (p) => p.s === 0 && p.i > 0 ? 1 : 0); g.pieces.forEach((p) => { p.over = 40; }); g.cap.fill(Infinity); // (as if its floors were stiff enough to hang)
    expect(settle(g, gone).dead.reduce((a, b) => a + b, 0)).toBeLessThan(g.pieces.length); expect(settle(g, gone, { tips }).dead.every((d) => d === 1)).toBe(true);
  });
});
it('has a plain street to stand beside', () => { expect(verdict(plan({ streets: [lane] }))).toBe('stands'); });
