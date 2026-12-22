// Faults 1 and 2 of docs/research/v2-for-real/big/TESTER-FAULTS.md: there rock never broke. Here a hall's roof is as thick as the
// rock over it, spans no further than that, and carries what stands above.
import { describe, expect, it } from 'vitest';
import { settle } from '../../src/fall/graph';
import { tips } from '../../src/fall/steady';
import { compile } from '../../src/plan/compile';
import type { Hall, Plan } from '../../src/plan/plan';
import { house, plan, rules, why } from './plans';

const hall = (p: Partial<Hall> = {}): Hall => ({ id: 'hall', foot: [0, 0, 32, 32], floor: 100, high: 10, ...p });
const under = (cover: number, p: Partial<Hall> = {}, rest: Partial<Plan> = {}): Plan => plan({ ground: () => 110 + cover, halls: [hall(p)], ...rest });

describe('rock breaks', () => {
  it('1: a metre of rock over a gap of 200 m is refused, and so is every thin roof', () => {
    expect(rules(under(1, { foot: [0, 0, 200, 200] }))).toContain('hall'); expect(rules(under(6, { foot: [0, 0, 200, 200] }))).toContain('reach'); expect(rules(under(20))).toContain('reach');
  });
  it('a roof as thick as the hall is wide stands', () => { expect(why(compile(under(34)))).toBe(''); expect(why(compile(under(34, { foot: undefined, round: { mid: [16, 16], r: 15 } })))).toBe(''); });
  it('1: needles under a plaza are refused, as piers of a hall and as pillars of the ground', () => {
    expect(rules(under(20, { high: 60, floor: 50, piers: { wide: 1, mat: 'concrete' } }))).toContain('post');
    const needle = (w: number, tall: number): Plan => plan({ ground: (x, z) => Math.abs(x - 10) < w / 2 && Math.abs(z - 10) < w / 2 ? tall : 0, buildings: [house({ id: 'hut', foot: [7.5, 7.5, 12.5, 12.5], storeys: 1 })] });
    expect(why(compile(needle(8, 100)))).toContain('pillar of rock'); expect(why(compile(needle(20, 100)))).toBe('');
  });
  it('2: rock cannot creep out over a void: a house over a hall stands on the hall’s roof, not on the ground', () => {
    const p = under(34, {}, { buildings: [house({ id: 'over', foot: [6, 6, 26, 26] })] }), m = compile(p); expect(why(m)).toBe('');
    const foot = m.graph.pieces.filter((q) => q.owner === 'over' && q.s === 0); expect(foot.length).toBe(16); expect(foot.every((q) => !q.ground && q.on.every((r) => m.graph.pieces[r].kind === 'rock'))).toBe(true);
    const f = settle(m.graph, Uint8Array.from(m.graph.pieces, (q) => q.kind === 'rock' && !q.ground ? 1 : 0), { tips }); expect(m.graph.owners.get('over')!.some((i) => f.state.stands[i])).toBe(false);
  });
  it('halls one over the other: the lower carries the floor of the upper', () => {
    const two = (gap: number): Plan => plan({ ground: () => 100 + 10 + gap + 10 + 34, halls: [hall(), hall({ id: 'upper', floor: 110 + gap })] }); expect(why(compile(two(34)))).toBe(''); expect(rules(two(10))).toContain('reach');
  });
  it('a mouth in the cliff is allowed where the plan says so', () => {
    const cliff = (mouths?: [number, number][]): Plan => plan({ ground: (x) => x > 36 ? 100 : 146, halls: [hall({ mouths })] }); expect(rules(cliff())).toContain('hall'); expect(rules(cliff([[36, 4], [36, 12], [36, 20], [36, 28], [36, -4], [36, 36]]))).not.toContain('hall');
  });
});
