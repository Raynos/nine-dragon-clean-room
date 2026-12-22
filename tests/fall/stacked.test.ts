// Whatever is forgiven for one piece could be stacked fifty times. A checker did that with the 0.15 m a cornice may stick out:
// 25 houses, each 0.15 m further than the last, ended 3.6 m past the first and stood. Every such allowance is tried here.
import { describe, expect, it } from 'vitest';
import { compile } from '../../src/plan/compile';
import type { Plan } from '../../src/plan/plan';
import { good, house, plan, rules, stepping, why } from './plans';

const says = (p: Plan): string => [...new Set(rules(p))].sort().join(' ');
describe('small steps are one big step', () => {
  const past = (mat: string, step: number, over: number): Plan => stepping(mat, step, Math.ceil(over / step) + 1, 60);
  for (const [mat, reach] of [['concrete', 2.5], ['steel', 5], ['walled', 2.5], ['timber', 1.5]] as const) for (const step of [.02, .05, .1, .14, .15, .16, .3, .9]) it(`${mat}, ${step} m at a time, past ${reach} m`, () => { expect(rules(past(mat, step, reach + .1))).toContain('reach'); });
  it('up to its reach, small steps are as good as one', () => { for (const step of [.1, .25, .5]) expect(rules(past('concrete', step, 2.4)), `${step}`).not.toContain('reach'); });
  it('brick reaches nothing: one cornice, and never a second', () => { expect(says(stepping('brick', .15, 2))).toBe(''); expect(says(stepping('brick', .14, 3))).toBe('reach'); expect(says(stepping('brick', .02, 9))).toContain('reach'); });
  it('nor when the steps go round the corner, or into another material', () => {
    const at = (i: number): [number, number] => [Math.ceil(i / 2) * .15, Math.floor(i / 2) * .15]; expect(rules(plan({ buildings: Array.from({ length: 40 }, (_, i) => house({ id: `h${i}`, foot: [at(i)[0], at(i)[1], at(i)[0] + 60, at(i)[1] + 60], on: i ? `roof:h${i - 1}` : 'ground', storeys: 1, mat: i % 2 ? 'steel' : 'walled' })) }))).toContain('reach');
  });
  it('a pier, a deck and a house on it all spend the same reach', () => { const p = good['stacked flyover'](); p.buildings.push(house({ id: 'hut', foot: [-10, -9.5, 0, -1], bay: 4.3, on: 'span:upper', storeys: 1, mat: 'concrete' })); expect(rules(p)).toContain('reach'); });
});
describe('nothing is counted twice, or where it is not', () => {
  const track = (piers: object): Plan => plan({ streets: [{ id: 'a', line: [[-3, -9], [-3, 9]], wide: 6, on: 'ground' }, { id: 'b', line: [[63, -9], [63, 9]], wide: 6, on: 'ground' }], ground: (x) => x < 0 || x > 60 ? 20 : 0, spans: [{ id: 'deck', from: 'street:a', to: 'street:b', line: [[0, 0], [60, 0]], wide: 8, mat: 'concrete', deep: 1, piers: { on: 'ground', ...piers } }] });
  it('forty thin piers in one place are one thin pier', () => { expect(rules(track({ at: [15, 15, 15, 15, 30, 45], wide: .6, across: 6 }))).toContain('shared'); expect(rules(track({ at: [15, 15.05, 15.1, 30, 45], wide: .14, across: 6 }))).toContain('shared'); });
  it('a deck cut into slices by its piers gains no strength by the dozen', () => { const f = compile(track({ at: [15, 30, 45], wide: 2, across: 6 })); expect(why(f)).toBe(''); const cut = compile(track({ every: .5, wide: .25, across: 6 })).graph.pieces.filter((q) => q.kind === 'deck').reduce((a, q) => a + q.max, 0), whole = f.graph.pieces.filter((q) => q.kind === 'deck').reduce((a, q) => a + q.max, 0); expect(cut).toBeLessThan(whole * 1.5); });
  it('a leaning leg drawn twice is one leg', () => {
    const legs = [[10, 22], [50, 38], [10, 22], [50, 38]].map(([x, head]) => ({ foot: [x, 0] as [number, number], head })), p = { ...track({ at: [] }), rakers: [{ id: 'legs', under: 'deck', on: 'ground' as const, wide: 1.5, mat: 'concrete', legs }] }; expect(rules(p)).toContain('shared');
  });
  it('a foot half over the edge stands on the half that is not: what sticks out does not keep it from tipping', () => { expect(says(plan({ buildings: [house({ id: 'a', storeys: 5 }), house({ id: 'b', foot: [18.7, 0, 21.2, 20], bay: 2.5, on: 'roof:a', storeys: 3 })] }))).toMatch(/slim|tips/); });
  it('a shelf on a house on a shelf: the second counts from the first', () => {
    const shelf = (id: string, on: string, x: number) => ({ id, on, line: [[x, 0], [x, 20]] as [[number, number], [number, number]], in: 1, out: 7, mat: 'steel', held: 'strut' as const, off: 5, thick: .8 }), base = plan({ buildings: [house({ id: 'tower', storeys: 12 }), house({ id: 'one', foot: [20, 0, 27, 20], bay: 7, on: 'shelf:low', storeys: 4, mat: 'steel' })], shelves: [shelf('low', 'floor:tower@4', 20)] });
    expect(says(base)).toBe(''); expect(rules({ ...base, shelves: [...base.shelves!, shelf('high', 'floor:one@3', 27)] })).toContain('reach');
  });
  it('a wall with gaps in it holds nothing at the gaps', () => {
    const p = (walls: Plan['walls']): Plan => plan({ ground: (x) => x < 0 ? 107 : 100, earth: (x) => [{ is: 'soil', deep: x < 0 ? 7 : 0 }, { is: 'rock', deep: 200 }], walls, buildings: [house({ id: 'hut', foot: [-14, 0, -4, 10], storeys: 2 })] }), piece = (a: number, b: number) => ({ id: `w${a}`, line: [[0, a], [0, b]] as [number, number][], thick: 4.5, mat: 'concrete' });
    expect(says(p([piece(-50, 60)]))).toBe(''); expect(rules(p(Array.from({ length: 50 }, (_, i) => piece(-50 + i * 2.2, -48.9 + i * 2.2))))).toContain('earth');
  });
});
