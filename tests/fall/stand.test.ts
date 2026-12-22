// B4a: does it stand? The check has to refuse what an earlier one passed, and pass what is honest.
import { describe, expect, it } from 'vitest';
import { Mode, settle, solve, touched, copy, type Graph } from '../../src/fall/graph';
import { MATS, SPARE } from '../../src/fall/materials';
import { tips } from '../../src/fall/steady';
import { compile, forGame } from '../../src/plan/compile';
import type { Building, Plan, Span } from '../../src/plan/plan';
import { broken, good, house, plan, rules, stepping, why, widening } from './plans';

/** down for good once these are gone */
const lose = (g: Graph, hit: (id: string) => boolean): number => { const gone = Uint8Array.from(g.pieces, (p) => hit(p.id) ? 1 : 0); return settle(g, gone, { tips }).dead.reduce((a, b) => a + b, 0) / g.pieces.length; };

describe('side reach adds up all the way from the ground', () => {
  it('refuses the block that ends 45 m past its foot, in every material', () => {
    for (const mat of ['concrete', 'steel', 'brick']) { const m = compile(widening(mat)); expect(m.faults.some((f) => f.rule === 'reach'), mat).toBe(true); expect(why(m)).toContain('45.0 m past'); }
  });
  it('refuses the houses that step out to 55 m past', () => {
    for (const mat of ['concrete', 'steel', 'brick']) { const m = compile(stepping(mat)); expect(m.faults.filter((f) => f.rule === 'reach').length, mat).toBeGreaterThan(9); expect(why(m)).toContain('55.0 m past'); }
  });
  it('refuses the same outline in steps too small to see', () => {
    // each step alone is well inside the limit: only the sum gives it away
    for (const step of [2.5, 1.25, .5]) expect(rules(stepping('concrete', step, Math.ceil(12 / step))), `${step} m steps`).toContain('reach');
    expect(rules(stepping('steel', .5, 14))).toContain('reach');
  });
  it('allows 2.5 m in concrete, 5 m in steel and none in brick, in all', () => {
    const ends = (mat: string, step: number, count: number): boolean => !compile(stepping(mat, step, count + 1)).faults.some((f) => f.rule === 'reach');
    expect([ends('concrete', 2.5, 1), ends('concrete', 1.25, 2), ends('concrete', 2.5, 2), ends('concrete', 1.25, 3)]).toEqual([true, true, false, false]);
    expect([ends('steel', 5, 1), ends('steel', 2.5, 2), ends('steel', 5, 2), ends('steel', 2.5, 3)]).toEqual([true, true, false, false]);
    expect([ends('brick', 0, 1), ends('brick', .5, 1), ends('brick', 2.5, 1)]).toEqual([true, false, false]);
    expect([MATS.concrete.over, MATS.steel.over, MATS.brick.over]).toEqual([2.5, 5, 0]);
  });
  it('does not forgive reach when the material changes on the way up', () => {
    const p = stepping('steel', 5, 3); p.buildings[1].foot = [5, 0, 25, 20]; p.buildings[2] = house({ id: 'house 2', foot: [7.5, 0, 27.5, 20], on: 'roof:house 1', storeys: 1 });
    expect(rules(p)).toContain('reach');
  });
});

describe('honest things pass', () => { for (const [name, p] of Object.entries(good)) it(name, () => { expect(why(compile(p()))).toBe(''); expect(() => forGame(p())).not.toThrow(); }); });
describe('broken plans are refused, each with its reason', () => { for (const [name, [rule, p]] of Object.entries(broken)) it(name, () => { const m = compile(p()); expect(m.faults.map((f) => f.rule)).toContain(rule); expect(m.faults.every((f) => f.why.length > 10)).toBe(true); expect(() => forGame(p())).toThrow(/does not stand/); }); });

describe('spare strength', () => {
  const block = (spare?: number): Graph => compile(plan({ buildings: [house({ id: 'h', storeys: 16, spare, story: spare ? 'it comes apart' : undefined })] })).graph;
  const corner = (id: string): boolean => id === 'h/0/0,0', middle = (id: string): boolean => id === 'h/0/1,1', side = (id: string): boolean => /^h\/0\/\d,0$/.test(id), halfOf = (id: string): boolean => /^h\/0\/\d,[01]$/.test(id);
  it('is 2: a small blast scars a 16-storey house, half its foot brings it down', () => {
    expect(SPARE).toBe(2); const g = block();
    expect(lose(g, corner)).toBeLessThan(.1); expect(lose(g, middle)).toBeLessThan(.1); expect(lose(g, side)).toBeLessThan(.3); expect(lose(g, halfOf)).toBeGreaterThan(.9);
  });
  it('at 1.2, which a story block may ask for, one inner bay is enough', () => { expect(lose(block(1.2), middle)).toBeGreaterThan(.9); });
  it('is asked of the material as well: a wall that can only just carry the house is refused', () => { expect(rules(plan({ buildings: [house({ id: 'h', storeys: 4, mat: 'brick' })] }))).toEqual([]); expect(rules(plan({ buildings: [house({ id: 'h', storeys: 5, mat: 'brick' })] }))).toContain('load'); });
});

describe('the quick answer and the slow one', () => {
  const town = (): Plan => {
    const buildings: Building[] = [], spans: Span[] = [];
    for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) {
      buildings.push(house({ id: `h${i},${k}`, foot: [i * 32, k * 32, i * 32 + 20, k * 32 + 20], storeys: 7 + (i * 7 + k * 5) % 9, mat: (i + k) % 4 ? 'concrete' : 'steel', voids: (i + k) % 2 ? [] : [{ bays: [1, 1, 3, 3], from: 0, to: 4, why: 'court' }] }));
      if (!((i + k) % 3)) buildings.push(house({ id: `r${i},${k}`, foot: [i * 32 + 2.5, k * 32, i * 32 + 12.5, k * 32 + 15], on: `roof:h${i},${k}`, storeys: 3 }));
      if (i && !((i + k) % 2)) spans.push({ id: `b${i},${k}`, from: `h${i - 1},${k}@6`, to: `h${i},${k}@6`, line: [[i * 32 - 12, k * 32 + 10], [i * 32, k * 32 + 10]], wide: 4, mat: 'steel', piers: i % 2 ? { at: [6], on: 'ground' } : undefined });
    }
    return plan({ buildings, spans });
  };
  /** the rule again, written plainly from its three lines and asked until nothing changes */
  function slow(g: Graph, dead: Uint8Array): Uint8Array {
    const P = g.pieces, n = P.length, used = new Float64Array(n).fill(Infinity), way = new Uint8Array(n), w = (i: number, s: number): number => 2 * (s % 2 ? P[i].hz : P[i].hx);
    const look = (i: number, s: number, ok: (q: number) => boolean): [number, number, number] | null => { let d = 0, last = i, q = P[i].side[s]; for (let c = 0; c < 200; c++) { if (q < 0 || dead[q]) return null; if (P[q].owner !== P[i].owner) return way[q] ? [q, d, P[last].rim?.[q]?.[0] ?? 0] : null; if (ok(q)) return [q, d, 0]; d += w(q, s); last = q; q = P[q].side[s]; } return null; };
    for (const layer of g.layers) {
      const live = layer.filter((i) => !dead[i]);
      for (const i of live) { const p = P[i], on = p.on.filter((q) => way[q]); if (p.ground) { way[i] = 1; used[i] = 0; continue; } if (!on.length) continue; const base = Math.max(...on.map((q) => used[q] + (p.rim?.[q]?.[0] ?? 0))); let lip = 0; if (on.every((q) => p.grip?.[p.on.indexOf(q)])) { const gs = on.map((q) => p.grip![p.on.indexOf(q)]!); if (gs.reduce((a, b) => a + b.area, 0) < p.hx * p.hz) continue; lip = Math.max(...[0, 1, 2, 3].map((c) => Math.min(...gs.map((b) => b.far[c])))); } const u = base + lip / Math.max(p.over, .15); if (u + (p.edge ?? 0) <= 1.0001) { way[i] = 1; used[i] = u; } }
      for (const [up, mark] of [[1, 2], [2, 3]]) { const was = way.slice(); for (const i of live) if (!was[i]) for (const ax of [0, 1]) { const ok = (q: number): boolean => was[q] > 0 && was[q] <= up, a = look(i, ax, ok), b = look(i, ax + 2, ok); if (a && b && a[1] + b[1] + w(i, ax) <= P[i].span + 1e-3) { const u = Math.max(used[a[0]] + a[2], used[b[0]] + b[2]); if (u + (P[i].edge ?? 0) > 1.0001) continue; way[i] = mark; used[i] = Math.max(Number.isFinite(used[i]) ? used[i] : 0, u); } } }
      const was = way.slice(); for (const i of live) if (!was[i]) for (let s = 0; s < 4; s++) { const a = look(i, s, (q) => was[q] === 1); if (a) { const u = used[a[0]] + a[2] + (a[1] + w(i, s)) / P[i].over; if (u + (P[i].edge ?? 0) <= 1.0001 && u < used[i] + 1e-9) { way[i] = 4; used[i] = u; } } }
    }
    return way;
  }
  it('agree after 150 random blasts, and so does looking only at what a blast could change', () => {
    const { graph: g, faults } = compile(town()); expect(faults.map((f) => f.why)).toEqual([]); const n = g.pieces.length, st = solve(g, new Uint8Array(n)); let seed = 5, fell = 0; const rnd = (): number => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let t = 0; t < 150; t++) {
      const c = g.pieces[Math.floor(rnd() * n)], r = 3 + rnd() * 9, dead = new Uint8Array(n), hit = new Set<string>(); g.pieces.forEach((p, i) => { if (Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) < r) { dead[i] = 1; hit.add(p.owner); } });
      const full = solve(g, dead), quick = solve(g, dead, copy(st), touched(g, hit)), plain = slow(g, dead);
      expect(quick.stands).toEqual(full.stands); expect([...full.stands]).toEqual([...plain].map((v) => v ? 1 : 0)); for (let i = 0; i < n; i++) { expect(Math.abs(quick.load[i] - full.load[i])).toBeLessThan(.5); if (!full.stands[i] && !dead[i]) fell++; }
    }
    expect(fell).toBeGreaterThan(1000);
  });
  it('loses no weight on the way down', () => {
    const { graph: g } = compile(town()), st = solve(g, new Uint8Array(g.pieces.length)); let all = 0, down = 0;
    g.pieces.forEach((p, i) => { all += p.dead + p.live; if (st.mode[i] === Mode.Bears && p.ground) down += st.load[i]; }); expect(down / all).toBeCloseTo(1, 4);
  });
});

it('checks a city of 600 houses in seconds', () => {
  const buildings: Building[] = []; for (let i = 0; i < 25; i++) for (let k = 0; k < 24; k++) buildings.push(house({ id: `h${i},${k}`, foot: [i * 30, k * 30, i * 30 + 20, k * 30 + 20], storeys: 12 + (i * 7 + k * 5) % 14 }));
  const t = performance.now(), { graph: g, faults } = compile(plan({ buildings })), made = performance.now() - t; expect(faults).toEqual([]);
  const dead = new Uint8Array(g.pieces.length), st = solve(g, dead), a = performance.now(); solve(g, dead, st); const all = performance.now() - a; for (const i of g.owners.get('h2,2')!) if (g.pieces[i].s === 0) dead[i] = 1; const b = performance.now(), only = touched(g, ['h2,2']); solve(g, dead, st, only); const one = performance.now() - b;
  console.log(`${g.pieces.length} pieces: compile ${made.toFixed(0)} ms, solve ${all.toFixed(1)} ms, one blast ${one.toFixed(2)} ms`); expect(one).toBeLessThan(all); expect(made).toBeLessThan(60000);
});
