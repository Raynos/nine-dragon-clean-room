// The ways a checker made falling things stand, and a maker of random plans that looks for the next one (cheats.ts).
// More of those: CHEATS=1000 node tools/test.mjs tests/fall/cheats.test.ts
import { describe, expect, it } from 'vitest';
import { settle } from '../../src/fall/graph';
import { tips } from '../../src/fall/steady';
import { compile } from '../../src/plan/compile';
import { five } from '../../src/plan/five';
import type { Cable, Plan, Span } from '../../src/plan/plan';
import { all, cheats, dice, numbers } from './cheats';
import { house, plan, rules, why } from './plans';

const says = (p: Plan): string => [...new Set(rules(p))].sort().join(' '), told = (p: Plan): string => compile(p).faults.map((f) => `${f.what} [${f.rule}]: ${f.why}`).join('\n'), MANY = Number(process.env.CHEATS ?? 60);
const track = (o: Partial<Span>, piers: object, more: Partial<Plan> = {}): Plan => plan({ ground: (x) => x < 0 || x > 60 ? 20 : 0, streets: [-3, 63].map((x, i) => ({ id: `s${i}`, line: [[x, -12], [x, 12]] as [number, number][], wide: 6, on: 'ground' })), spans: [{ id: 'deck', from: 'street:s0', to: 'street:s1', line: [[0, 0], [60, 0]], wide: 12.8, mat: 'steel', deep: 1.5, piers: { every: 10, wide: 2, across: 3, mat: 'steel', on: 'ground', ...piers }, ...o }], ...more });
const cliff = (x: number): number => x < 0 ? 200 : 100, shelf = { id: 'row', line: [[0, 0], [0, 40]] as [[number, number], [number, number]], y: 170, out: 7, mat: 'concrete', held: 'strut' as const, off: 6, thick: .8 };

describe('every step to the side goes into one sum', () => {
  const stack = (n: number, on: 'pier' | 'span', dz: number, o: Partial<Span> = {}, across = 3): Plan => plan({ buildings: [house({ id: 'w', foot: [-20, -40, 0, 60], storeys: 4 * n + 2 }), house({ id: 'e', foot: [60, -40, 80, 60], storeys: 4 * n + 2 })], spans: Array.from({ length: n }, (_, i) => ({ id: `s${i}`, from: `w@${4 * i + 4}`, to: `e@${4 * i + 4}`, line: [[-1, i * dz], [61, i * dz]], wide: 5, mat: 'steel', deep: 1.5, piers: { at: [11, 21, 31, 41, 51], wide: 2, across, mat: 'steel', on: i ? `${on}:s${i - 1}` : 'ground' }, ...o })) });
  it('1: decks on the edges of decks', () => { expect(says(stack(4, 'span', 0))).toBe(''); expect(says(stack(2, 'span', 4.9, { wide: 12.8 }))).toContain('reach'); expect(says(stack(5, 'span', 2, { wide: 9 }))).toContain('reach'); });
  it('3: piers that miss the one below a little, every time', () => { expect(says(stack(3, 'pier', 0))).toBe(''); expect(says(stack(3, 'pier', .06, { wide: 3 }))).toBe(''); for (const dz of [.09, .3, .55]) expect(says(stack(4, 'pier', dz)), `${dz}`).toContain('reach'); });
  it('3: a pier a tenth past the roof it is on', () => { const p = (z: number): Plan => plan({ buildings: [house({ id: 'a', foot: [-20, -20, 0, 20], storeys: 8 }), house({ id: 'b', foot: [60, -20, 80, 20], storeys: 8 }), house({ id: 'low', foot: [20, -10, 40, 10], storeys: 3 })], spans: [{ id: 's', from: 'a@7', to: 'b@7', line: [[-1, z], [61, z]], wide: 16, mat: 'steel', piers: { at: [30], wide: 2, across: 16, mat: 'steel', on: 'roof:low' } }] }); expect(says(p(1.9))).toBe(''); expect(says(p(3.4))).toContain('reach'); });
  it('1: a deck wider than the walls it ends in', () => { const p = (wide: number): Plan => plan({ buildings: [house({ id: 'a', foot: [-20, -20, 0, 20], storeys: 6 }), house({ id: 'b', foot: [14, -20, 34, 20], storeys: 6 })], spans: [{ id: 'd', from: 'a@4', to: 'b@4', line: [[-1, 0], [15, 0]], wide, mat: 'concrete', deep: 1.2 }] }); expect(says(p(40))).toBe(''); expect(says(p(44))).toBe(''); expect(says(p(46))).toContain('reach'); });
});

describe('2: a deck turns over', () => {
  const side = (z0: number, storeys: number): Partial<Plan> => ({ buildings: [house({ id: 'homes', foot: [2, z0, 58, z0 + 5], bay: 5, on: 'span:deck', storeys, mat: 'steel' })] });
  it('with eight storeys along one edge, and not with one down its middle', () => { expect(says(track({}, {}, side(1.4, 8)))).toContain('tips'); expect(says(track({}, { across: 9 }, side(-2.5, 2)))).toBe(''); });
  it('in the running game too, when what held the other edge down is gone', () => {
    const p = track({ wide: 16 }, { across: 8 }, { buildings: [['near', 3], ['far', -8]].map(([id, z]) => house({ id: id as string, foot: [2, z as number, 58, z as number + 5], bay: 5, on: 'span:deck', storeys: 3, mat: 'steel' })) }), { graph: g } = compile(p, { keep: true }), all = settle(g, new Uint8Array(g.pieces.length), { tips }), one = settle(g, Uint8Array.from(g.pieces, (q) => q.owner === 'far' ? 1 : 0), { tips }), up = (f: typeof all): number => g.owners.get('deck')!.filter((i) => g.pieces[i].kind === 'deck' && f.state.stands[i]).length;
    expect(up(all)).toBeGreaterThan(10); expect(up(one)).toBeLessThan(3); // (the two ends lie on the ground at full width)
  });
});

describe('4: every pull on one place goes into one sum', () => {
  const two = (cables: Cable[]): Plan => plan({ buildings: [house({ id: 'a', storeys: 12 }), house({ id: 'b', foot: [120, 0, 140, 20], storeys: 12 })], cables }), line = (id: string): Cable => ({ id, from: 'a@roof', to: 'b@roof', ropes: 4, thick: .1, sag: 6, load: 20 });
  it('ropes on a bay', () => { expect(says(two([line('one')]))).toBe(''); expect(says(two(['one', 'two', 'three', 'four'].map(line)))).toContain('end'); });
  it('cables in the rock', () => { const pin = (n: number): Plan => plan({ ground: (x) => x < 0 || x > 300 ? 170 : 60, cables: Array.from({ length: n }, (_, i) => ({ id: `c${i}`, from: [-3, i * .5, 150], to: [303, i * .5, 150], ropes: 8, thick: .08, sag: 20, load: 5 })) }); expect(says(pin(3))).toBe(''); expect(says(pin(12))).toBe('earth'); });
  it('leaning legs', () => { const legs = (n: number): Plan => plan({ buildings: [house({ id: 't', foot: [0, 0, 40, 40], bay: 10, storeys: 3 }), house({ id: 'w', foot: [-40, 0, -10, 40], storeys: 14 }), house({ id: 'e', foot: [50, 0, 80, 40], storeys: 14 })], spans: Array.from({ length: n }, (_, i) => ({ id: `d${i}`, from: 'w@7', to: 'e@7', line: [[-11, 11.4 + i * 2.6], [51, 11.4 + i * 2.6]], wide: 2.4, mat: 'steel', deep: 1.5 })), rakers: Array.from({ length: n }, (_, i) => ({ id: `r${i}`, under: `d${i}`, on: 'roof:t', wide: 1, mat: 'steel', legs: [{ foot: [13, 11.4 + i * 2.6], head: 19 }, { foot: [17, 11.4 + i * 2.6], head: 33 }] })) }); expect(says(legs(1))).toBe(''); expect(says(legs(3))).toBe('post'); });
});

describe('5 to 7: a support is what is really there', () => {
  it('5: one beam does not carry 40 m of shelf', () => { for (const [bay, r] of [[5, ''], [20, 'reach'], [40, 'reach']] as const) expect(says(plan({ ground: cliff, shelves: [{ ...shelf, bay }] })), `${bay}`).toBe(r); });
  it('6: a blade, a needle', () => {
    const blade = (w: number, turn = 0) => (x: number, z: number): number => { const u = x * Math.cos(turn) + z * Math.sin(turn); return u < 0 && u > -w ? 200 : 20; };
    for (const w of [3, 4, 8, 16, 21]) expect(says(plan({ ground: blade(w), shelves: [shelf] })), `${w} m`).toContain('earth'); expect(says(plan({ ground: blade(26), shelves: [shelf] }))).toBe('');
    for (const x of [-2, -9, -18]) expect(says(plan({ ground: blade(20, .4), masts: [{ id: 'm', at: [x, 0], on: 'ground', high: 12, wide: 1, mat: 'steel', sunk: 2.5 }] })), `${x}`).toContain('earth');
    expect(says(plan({ ground: (x, z) => Math.abs(x) < 1.5 && Math.abs(z) < 1.5 || x > 200 ? 200 : 20, cables: [{ id: 'c', from: [0, 0, 199], to: [204, 0, 199], ropes: 6, thick: .1, sag: 6, load: 50 }] }))).toContain('earth');
  });
  it('6: rock that is only a skin, or a hall', () => { const p = (more: Partial<Plan>): Plan => plan({ ground: cliff, shelves: [shelf], ...more }); expect(says(p({ earth: () => [{ is: 'rock', deep: 20 }, { is: 'fill', deep: 300 }] }))).toContain('earth'); expect(says(p({ halls: [{ id: 'cave', foot: [-34, 0, -2, 40], floor: 160, high: 16, bay: 8, mouths: [[4, 4], [4, 12], [4, 20], [4, 28], [4, 36], [4, -4], [4, 44]] }] }))).toContain('earth'); });
  it('6: a street half over the air, and a bridge that starts there', () => {
    const gorge = (wide: number): Plan => plan({ ground: (x) => x < 0 || x > 120 ? 200 : 100, streets: [-1, 121].map((x, i) => ({ id: `s${i}`, line: [[x, -30], [x, 30]] as [number, number][], wide, on: 'ground' })), spans: [{ id: 'd', from: 'street:s0', to: 'street:s1', line: [[wide / 2 - 1, 0], [121 - wide / 2, 0]], wide: 8, mat: 'truss', deep: 3 }] });
    expect(rules(gorge(90))).toEqual(expect.arrayContaining(['air', 'end']));
  });
  it('7: bolts by their length', () => { const p = (bolts: number): Plan => plan({ ground: (x) => x < 0 ? 109 : 100, earth: (x) => [{ is: x < 0 && x > -3 ? 'soil' : 'rock', deep: 400 }], walls: [{ id: 'w', line: [[.3, -40], [.3, 60]], thick: .6, mat: 'concrete', bolts }], buildings: [house({ id: 'h', foot: [-16, 0, -4, 10], storeys: 1 })] }); expect(says(p(14))).toBe(''); for (const b of [3, 5, 8]) expect(says(p(b)), `${b} m`).toContain('wall'); });
  it('a cable runs past things, not through them', () => {
    const p = (o: Partial<Cable>, more: Partial<Plan> = {}): Plan => plan({ buildings: [house({ id: 'a', storeys: 10 }), house({ id: 'b', foot: [120, 0, 140, 20], storeys: 10 }), ...more.buildings ?? []], ground: more.ground ?? (() => 0), cables: [{ id: 'k', from: 'a@roof', to: 'b@roof', ropes: 2, thick: .08, sag: 5, load: 4, ...o }] });
    expect(says(p({}))).toBe(''); expect(says(p({}, { buildings: [house({ id: 'mid', foot: [60, 0, 80, 20], storeys: 12 })] }))).toBe('shared'); expect(says(p({}, { buildings: [house({ id: 'low', foot: [60, 0, 80, 20], storeys: 7 })] }))).toBe(''); expect(says(p({}, { ground: (x) => x > 40 && x < 80 ? 60 : 0 }))).toBe('shared'); expect(says(p({ sag: 60 }, { ground: () => 100 }))).toBe('shared');
  });
});

describe('8: the wind tips what a bridge stands on', () => {
  const train = (thick: number): Plan => { const p = five.train(); (p.spans[0].piers as { legs: { thick: number } }[])[0].legs.thick = thick; return p; };
  it('the railway on legs of 1.5 and 2 m falls across the line, and on 3 m it stands', () => { for (const w of [1.5, 2]) expect(told(train(w)), `${w} m`).toMatch(/typhoon tips railway\/pier2 over across the line/); expect(told(train(3))).toBe(''); });
  const via = (long: number, high: number, across: number, wide = 8): Plan => plan({ ground: (x) => x < 0 || x > long ? high : 0, streets: [-3, long + 3].map((x, i) => ({ id: `s${i}`, line: [[x, -12], [x, 12]] as [number, number][], wide: 6, on: 'ground' })), spans: [{ id: 'd', from: 'street:s0', to: 'street:s1', line: [[0, 0], [long, 0]], wide, mat: 'steel', deep: 1.5, piers: { every: 25, wide: 3, across, mat: 'concrete', on: 'ground' } }] });
  it('a deck holds the heads of narrow piers only where it is short for its width', () => { expect(told(via(50, 40, 2.5))).toBe(''); expect(told(via(400, 40, 2.5))).toMatch(/too slender to hold its head/); expect(told(via(400, 40, 9))).toBe(''); });
  it('what the wind does to a bridge on a bridge, or to houses on one, comes down on the lowest piers too', () => {
    const homes = (storeys: number): Plan => { const p = via(400, 40, 9, 12); return { ...p, buildings: [house({ id: 'homes', foot: [150, -5, 250, 5], bay: 5, on: 'span:d', storeys, mat: 'steel' })] }; };
    expect(told(homes(1))).toBe(''); expect(rules(homes(8))).toContain('tips');
  });
});

describe('8: the wind turns an arch over about its feet', () => {
  const bow = (wide: number, storeys: number, o: object = {}): Plan => plan({ ground: (x) => x < 0 || x > 200 ? 120 : 10, streets: [-3, 203].map((x, i) => ({ id: `s${i}`, line: [[x, -9], [x, 9]] as [number, number][], wide: 6, on: 'ground' })), spans: [{ id: 'd', from: 'street:s0', to: 'street:s1', line: [[0, 0], [200, 0]], wide: 6, mat: 'steel', deep: 1.5, piers: { at: [20, 40, 60, 80, 100, 120, 140, 160, 180], wide: 2.2, across: 6, mat: 'concrete', on: 'arch:r' } }], arches: [{ id: 'r', under: 'd', feet: [[1.5, 0], [198.5, 0]], clear: 1, wide, deep: 4, solid: .2, mat: 'truss', ...o }], buildings: storeys ? [house({ id: 'k', on: 'span:d', foot: [10, -2.5, 190, 2.5], storeys, mat: 'steel', bay: 5 })] : [] });
  it('200 m of truss, 10 m wide and 110 high, with two storeys on its deck: 128,900 tonne-metres by hand against 82,000', () => { expect(told(bow(10, 2))).toMatch(/r \[tips\]: a typhoon from the side turns it over about its two feet/); expect(rules(bow(10, 1, { mat: 'concrete', solid: .4 }))).toContain('tips'); expect(told(bow(10, 1, { mat: 'concrete', solid: 1 }))).toBe(''); });
  it('the great arch stands 18.8 m wide, and not 14', () => { const p = (wide: number): Plan => { const q = five['great arch'](); q.arches![0].wide = wide; (q.spans[0].piers as { across: number }).across = wide - 2.8; return q; }; expect(told(p(18.8))).toBe(''); expect(rules(p(14))).toContain('tips'); });
});

describe('9: loose earth at the top of its own slope', () => {
  const bank = (is: 'soil' | 'fill' | 'rock', degrees: number, storeys: number, gap: number): Plan => plan({ earth: () => [{ is, deep: 80 }], ground: (x) => 100 - Math.min(40, Math.max(0, (x - 20 - gap) * Math.tan(degrees * Math.PI / 180))), buildings: [house({ id: 't', foot: [0, 0, 20, 20], storeys })] });
  it('carries a house well back from the edge, and not at it', () => { for (const [is, deg, n] of [['soil', 40, 20], ['soil', 40, 12], ['soil', 30, 20], ['soil', 20, 20], ['fill', 30, 8]] as const) { expect(told(bank(is, deg, n, 1)), `${is} ${deg}`).toMatch(/so near the edge of a slope/); if (n < 20) expect(told(bank(is, deg, n, 65)), `${is} ${deg}`).toBe(''); } expect(told(bank('soil', 20, 4, 1))).toBe(''); expect(told(bank('rock', 40, 20, 6))).toBe(''); });
  it('nor with its foot on the slope', () => { expect(told(plan({ earth: () => [{ is: 'soil', deep: 80 }], ground: (x) => Math.max(0, 60 - x * .84), buildings: [house({ id: 't', foot: [0, 0, 20, 20], storeys: 20 })] }))).toMatch(/so near the edge of a slope/); });
  it('a kerb is not a cliff', () => { expect(told(plan({ earth: () => [{ is: 'soil', deep: 80 }], ground: (x) => x < 21 ? 100 : 99.5, buildings: [house({ id: 't', foot: [0, 0, 20, 20], storeys: 8 })] }))).toBe(''); });
});

describe('light things are bolted down, and the wind can still beat the bolts', () => {
  const hut = (foot: [number, number, number, number], storeys: number, o: object = {}): Plan => plan({ buildings: [house({ id: 'hut', foot, storeys, mat: 'timber', bay: 4, storey: 2.8, ...o })] });
  it('stalls and huts stand, tall ones go over', () => { for (const [f, n] of [[[0, 0, 2, 2], 1], [[0, 0, 4, 4], 1], [[0, 0, 3, 30], 1], [[0, 0, 8, 8], 2]] as const) expect(told(hut([...f], n)), `${f}`).toBe(''); for (const f of [[0, 0, 2, 2], [0, 0, 3, 30]] as const) expect(told(hut([...f], 2)), `${f}`).toMatch(/typhoon tips it over/); });
  it('and in fill the bolts hold less', () => { expect(told({ ...hut([0, 0, 2, 2], 1), earth: () => [{ is: 'fill', deep: 40 }] })).toMatch(/typhoon tips it over/); });
  it('a thin tower or slab is told how deep to let its foot in, and then it stands', () => { for (const [f, n] of [[[0, 0, 60, 10], 20], [[0, 0, 15, 15], 30]] as const) { const p = (sunk?: number): Plan => plan({ buildings: [house({ id: 't', foot: [...f], storeys: n, sunk })] }), deep = Number(/Let its foot ([\d.]+) m into the rock/.exec(told(p()))?.[1]); expect(deep, `${f}`).toBeGreaterThan(0); expect(told(p(deep)), `${f}, ${deep} m`).toBe(''); } });
});

describe('numbers', () => {
  it('one plan with everything in it stands, and none of its numbers may be nothing, less than nothing, or beyond sense', () => {
    expect(why(compile(all()))).toBe(''); const none = /\.(climb|sunk|head|side|load|clear|in|from|to|solid|turn|bay)$|\.voids\.0\.bays\.[01]$|piers.*\.at\.\d+$|lifts/, slow: string[] = [];
    for (const [i, { at, is }] of numbers(all()).entries()) for (const v of [-is || -1, -.001, ...(none.test(at) ? [] : [0, 1e-9]), 1e9, NaN, Infinity]) { const p = all(); numbers(p)[i].put(v); const t = performance.now(); expect(compile(p).faults.length, `${at}: ${is} becomes ${v}`).toBeGreaterThan(0); if (performance.now() - t > 2000) slow.push(at); }
    expect(slow).toEqual([]);
  }, 120_000);
  it('a field nobody knows, a word nobody knows, a hole the wrong way round', () => { const p = (o: object): Plan => plan({ buildings: [house({ id: 'h', ...o })] }); expect(says(p({ strong: 9 }))).toBe('number'); expect(says(p({ storeys: '4' }))).toBe('number'); expect(says(p({ mat: 'toString' }))).toBe('size'); expect(says(p({ voids: [{ bays: [2, 2, 1, 1], from: 0, to: 1, why: 'x' }] }))).toBe('size'); expect(says(plan({ ground: cliff, shelves: [{ ...shelf, held: 'glue' as 'rope' }] }))).toBe('name'); });
  it('ground that is no number', () => { expect(says(plan({ ground: (x) => x > 5 ? NaN : 0, buildings: [house({ id: 'h' })] }))).toContain('number'); });
  it('a weak house only where the story takes it apart', () => { const p = (o: object): Plan => plan({ buildings: [house({ id: 'base', mat: 'brick', spare: 1, ...o }), house({ id: 'top', mat: 'brick', on: 'roof:base' })] }); expect(says(p({}))).toBe('size'); expect(says(p({ story: ' ' }))).toBe('size'); expect(says(p({ story: 'the block that comes apart' }))).toBe(''); });
});

describe('what hangs tight under a floor', () => {
  const under = (o: object = {}): Plan => plan({ ground: cliff, shelves: [shelf], buildings: [house({ id: 'homes', foot: [3, 0, 7, 40], bay: 5, on: 'shelf:row', storeys: 2, mat: 'timber' })], pods: [{ id: 'room', under: 'shelf:row', at: [3.5, 15], wide: 3, deep: 3, high: 2.7, mat: 'timber', ...o }] });
  it('a room under a cliff house falls with its floor, and only then', () => {
    const { graph: g, faults } = compile(under()); expect(faults).toEqual([]); const up = (re: RegExp): number => settle(g, Uint8Array.from(g.pieces, (q) => re.test(q.id) ? 1 : 0), { tips }).state.stands[g.owners.get('room')![0]]; expect(up(/^$/)).toBe(1); expect(up(/^row\/strut\/[23]$/)).toBe(0); expect(up(/^row\/strut\/7$/)).toBe(1);
  });
  it('refused: past the edge, too heavy, over nothing, through the ground, through a strut', () => { expect(says(under({ at: [6.5, 15] }))).toBe('rest'); expect(says(under({ mat: 'brick' }))).toBe('load'); expect(says(under({ under: 'shelf:none' }))).toBe('rest'); expect(says({ ...under(), ground: (x) => x < 0 ? 200 : 168 })).toContain('size'); expect(says(under({ at: [3.5, 12.5] }))).toContain('shared'); });
  it('a room under an upper floor of a house', () => { const p = (from: number): Plan => plan({ buildings: [house({ id: 'h', storeys: 6, voids: [{ bays: [1, 1, 3, 3], from, to: 4, why: 'a yard' }] })], pods: [{ id: 'room', under: 'floor:h@4', at: [10, 10], wide: 4, deep: 4, high: 3, mat: 'timber' }] }); expect(says(p(0))).toBe(''); });
  it('a haunch weighs, and carries nothing', () => {
    const p = (rise: number, piers = 15): Plan => track({ wide: 8, mat: 'concrete', deep: 1, haunch: { rise } }, { every: piers, across: 6, mat: 'concrete' }), m = compile(p(2)), load = (q: Plan): number => { const g = compile(q).graph; return g.pieces.reduce((a, b) => a + b.dead, 0); }; expect(why(m)).toBe(''); expect(m.graph.pieces.filter((q) => /haunch/.test(q.id)).length).toBeGreaterThan(4);
    expect(load(p(2))).toBeGreaterThan(load({ ...p(2), spans: p(2).spans.map(({ haunch: _, ...s }) => s) }) + 100); expect(says(p(2, 20))).toContain('reach');
    const f = settle(m.graph, Uint8Array.from(m.graph.pieces, (q) => /pier1$/.test(q.id) ? 1 : 0), { tips }); expect(m.graph.pieces.some((q, i) => /haunch/.test(q.id) && !f.state.stands[i])).toBe(true); expect(m.graph.pieces.every((q, i) => !/haunch/.test(q.id) || !f.state.stands[i] || f.state.stands[q.on[0]])).toBe(true);
  });
});

describe('random plans that try to cheat, against a sum by hand', () => {
  for (const [name, make] of Object.entries(cheats)) it(`${name}: ${MANY} of them`, () => {
    const got = { bad: 0, good: 0, near: 0 }; for (let i = 0; i < MANY; i++) { const { plan: p, by, sum } = make(dice(i * 7919 + 13)); got[by]++; const m = compile(p); if (by === 'bad') expect(m.faults.length, `${i}: ${sum}, and it was let through`).toBeGreaterThan(0); if (by === 'good') expect(why(m), `${i}: ${sum}`).toBe(''); }
    expect(got.bad, 'cheats among them').toBeGreaterThan(0); expect(got.good, 'and honest ones').toBeGreaterThan(0);
  }, 600_000);
});
