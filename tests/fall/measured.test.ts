// What falls when a building of measured pieces loses a support: against what the city's own tester said (told.json, written by
// tools/fall/tell.py: three of its small cities, five supports out of each). Many more, and the start hall: node tools/fall/same.mjs
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lacks, Standing, type Measured } from '../../src/fall/measured';

type Told = { city: string; d: Measured } | { city: string; took: string; blocks: number[]; fell: number[] };
const told = JSON.parse(readFileSync(new URL('./told.json', import.meta.url), 'utf8')) as Told[], cities = new Map(told.flatMap((q) => 'd' in q ? [[q.city, q.d] as const] : [])), takes = told.flatMap((q) => 'took' in q ? [q] : []);
/** the round in which each block goes, -1 for never; those taken out: 0 */
const rounds = (d: Measured, ids: number[]): number[] => { const s = new Standing(d), out = new Array<number>(d.nb).fill(-1); for (const i of ids) out[i] = 0; let r = 0; for (const w of s.lose(ids)) { r++; for (const i of w) out[i] = r; } return out; };
const wrong = (change: (d: Measured) => Measured): number => takes.filter((q) => rounds(change(cities.get(q.city)!), q.blocks).some((r, i) => (r > 0) !== (q.fell[i] > 0))).length;

describe('a building of measured pieces', () => {
  it('there are 15 supports to take out, and enough falls to tell', () => { expect(takes).toHaveLength(15); expect(takes.reduce((a, q) => a + q.fell.filter((r) => r > 0).length, 0)).toBeGreaterThan(80); expect(takes.some((q) => !q.fell.some((r) => r > 0))).toBe(true); for (const d of cities.values()) expect(lacks(d)).toEqual([]); });
  for (const q of takes) it(`${q.city} without ${q.took}: the same blocks as in the tester, each in its round`, () => expect(rounds(cities.get(q.city)!, q.blocks)).toEqual(q.fell.map((r, i) => q.blocks.includes(i) ? 0 : r)));
  it('not when a sudden load hits no harder, joints are twice as strong, or nothing weighs what it did', () => {
    expect(wrong((d) => ({ ...d, daf: d.daf.map(() => 1) }))).toBeGreaterThan(0);
    expect(wrong((d) => ({ ...d, lim: d.lim.map((v, i) => i % 7 < 3 && v ? v * 2 : v) }))).toBeGreaterThan(0);
    expect(wrong((d) => ({ ...d, dead: d.dead.map((v) => (v ?? 0) * 1.5) }))).toBeGreaterThan(0);
  });
  it('nor when rubble weighs nothing', () => expect(takes.filter((q) => { const d = cities.get(q.city)!, s = new Standing(d, false), fell = new Set([...s.lose(q.blocks)].flat()); return q.fell.some((r, i) => (r > 0) !== fell.has(i)); }).length).toBeGreaterThan(0));
  it('a block that breaks does not go over as well: its weight comes straight down', () => {
    type Inside = { give(L: object, ti: Uint8Array, over: Uint8Array): unknown; over: Uint8Array; tipped: Uint8Array; alive: Uint8Array; d: Measured };
    const go = (cut: number): Inside => { const d = cities.get('case-loop-stands')!, s = new Standing(d) as unknown as Inside, i = s.alive.indexOf(1), over = new Uint8Array(d.nb), c = new Float64Array(d.nb); over[i] = 1; c[i] = cut; s.give({ use: new Float64Array(d.nj), why: new Uint8Array(d.nj), cut: c, cutwhy: new Uint8Array(d.nb), gov: () => 0 }, new Uint8Array(d.nb), over); expect(s.alive[i]).toBe(0); return s; };
    expect(go(2).over.includes(1)).toBe(false); expect(go(0).over.includes(1)).toBe(true);
  });
  it('joints side by side in one stretch of concrete carry together: every joint as loaded as in the tester, and not without that rule', () => {
    const q = JSON.parse(readFileSync(new URL('./told-sections.json', import.meta.url), 'utf8')) as { d: Measured; blocks: number[]; fell: number[]; use: (number | null)[][] }, off = (d: Measured): { most: number; many: number } => { const s = new Standing(d); let most = 0, many = 0; s.watch = (round, L) => q.use[round - 1]?.forEach((v, j) => { if (!s.on[j]) return; const a = Math.min(L.use[j], 100), b = Math.min(v ?? 100, 100), e = Math.abs(a - b) / Math.max(1, Math.min(a, b)); most = Math.max(most, e); if (e > 1e-3) many++; }); for (const _ of s.lose(q.blocks)); return { most, many }; };
    expect(q.d.sec!.n).toBeGreaterThan(10); expect(rounds(q.d, q.blocks)).toEqual(q.fell.map((r, i) => q.blocks.includes(i) ? 0 : r)); expect(off(q.d).most).toBeLessThan(1e-5); expect(off({ ...q.d, sec: null }).many).toBeGreaterThan(5);
  });
  it('walls that overlap share the strip under their corners, and a storm may come when nobody is at home: every joint as loaded as in the tester, and not without either rule', () => {
    const told = JSON.parse(readFileSync(new URL('./told-rules.json', import.meta.url), 'utf8')) as Record<'corners' | 'sticks', { d: Measured; blocks: number[]; fell: number[]; use: (number | null)[][] }>, many = (q: typeof told.corners, d = q.d): number => { const s = new Standing(d); let n = 0; s.watch = (round, L) => q.use[round - 1]?.forEach((v, j) => { if (s.on[j] && Math.abs(Math.min(L.use[j], 9) - Math.min(v ?? 9, 9)) > 1e-3) n++; }); for (const _ of s.lose(q.blocks)); return n; };
    for (const q of [told.corners, told.sticks]) { expect(rounds(q.d, q.blocks)).toEqual(q.fell.map((r, i) => q.blocks.includes(i) ? 0 : r)); expect(q.fell.filter((r) => r > 0).length).toBeGreaterThan(10); expect(many(q)).toBe(0); }
    // the same weight, but nobody who could be out; and every strip as if it bore for one wall alone
    const s = told.sticks, q = told.corners; expect(many(s, { ...s.d, dead: s.d.dead.map((v, i) => (v ?? 0) + (s.d.live[i] ?? 0) / 2), live: s.d.live.map(() => 0) })).toBeGreaterThan(0);
    const lim = q.d.lim.slice(); let shared = 0; q.d.fl.forEach((f, j) => { const o = 7 * j, all = lim[o + 5]! * lim[o + 6]!; if (f & 4 && lim[o + 4]! < .999 * all) { shared++; lim[o + 4] = all; } }); expect(shared).toBeGreaterThan(0); expect(many(q, { ...q.d, lim })).toBeGreaterThan(0);
  });
  it('says which rules a building needs that it has not got', () => expect(lacks({ ...cities.get('case-loop-stands')!, left: { cable: 2, section: 0 } })).toEqual(['cable']));
});
