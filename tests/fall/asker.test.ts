// The asker and its thread's half, put together without a thread: what falls comes in rounds, once each, also when a second blast comes in between.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Asker, Court, Ties, type Ask, type Building } from '../../src/fall/asker';
import { settle } from '../../src/fall/graph';
import { Standing, type Measured } from '../../src/fall/measured';
import { tips } from '../../src/fall/steady';
import { compile } from '../../src/plan/compile';
import { planned } from './town';

type Told = { city: string; d: Measured } | { city: string; took: string; blocks: number[]; fell: number[] };
const told = JSON.parse(readFileSync(new URL('./told.json', import.meta.url), 'utf8')) as Told[], cities = new Map(told.flatMap((q) => 'd' in q ? [[q.city, q.d] as const] : [])), takes = told.flatMap((q) => 'took' in q ? [q] : []);
const both = (what: Building): { asker: Asker; court: Court; got: number[][]; quiet: () => number; mail: Ask[]; run: (steps?: number) => void } => {
  const mail: Ask[] = [], got: number[][] = []; let quiet = 0; const asker = new Asker((q) => mail.push(structuredClone(q))), court = new Court((a) => asker.hear(structuredClone(a)), () => 0); asker.onRound = (_, g) => got.push(g); asker.onQuiet = () => { quiet++; }; asker.open('b', what);
  return { asker, court, got, quiet: () => quiet, mail, run: (steps = 1000) => { for (let i = 0; i < steps; i++) { while (mail.length) court.ask(mail.shift()!); if (!court.busy) return; court.step(); } } };
};

describe('asking what falls next', () => {
  it('measured pieces: in the end just what the tester says, each once', () => { for (const q of takes) { const b = both({ measured: cities.get(q.city)! }); b.asker.lose('b', q.blocks); b.run(); const all = b.got.flat(); expect(new Set(all).size).toBe(all.length); expect([...all].sort((x, y) => x - y)).toEqual(q.fell.flatMap((r, i) => r >= 0 || q.blocks.includes(i) ? [i] : [])); expect(b.quiet()).toBe(1); } });
  it('what the blast cuts loose goes at once, before anything is asked', () => { let most = 0; for (const d of cities.values()) {
    // everything that stands on the ground itself goes, and with it the rest has nothing under it
    const feet = d.jb.filter((b, j) => !d.held[b] && !d.lean[j] && (d.ja[j] < 0 || !!d.held[d.ja[j]])), foot = [...new Set(feet)], b = both({ measured: d }); b.asker.lose('b', foot); const at = b.got[0], loose = new Ties(d).lose(foot), first = new Standing(d).lose(foot).next().value as number[]; most = Math.max(most, loose.length);
    expect(at).toEqual([...foot, ...loose]); for (const i of loose) expect(first).toContain(i); } expect(most).toBeGreaterThan(5); });
  it('a second blast in the middle of the first: nothing twice, and in the end it stands', () => {
    const d = cities.get('case-loop-stands')!, [x, y] = takes.filter((q) => q.city === 'case-loop-stands'), b = both({ measured: d }); b.asker.lose('b', x.blocks); b.run(1); b.asker.lose('b', y.blocks); b.run(); const all = b.got.flat(); expect(new Set(all).size).toBe(all.length); for (const i of [...x.blocks, ...y.blocks]) expect(all).toContain(i); const n = all.length; b.asker.lose('b', x.blocks); b.run(); expect(b.got.flat()).toHaveLength(n); });
  it('one after another, the second starts from how the first left it', () => { const d = cities.get('known-sticks-stands')!, [x, y] = takes.filter((q) => q.city === 'known-sticks-stands'), s = new Standing(d); for (const _ of s.lose(x.blocks)); const rest = [...s.lose([])].flat(); expect(rest).toEqual([]); for (const _ of s.lose(y.blocks)); expect([...s.lose([])].flat()).toEqual([]); });
  it('a plan made by rule answers the same way', () => { const { graph: g } = compile(planned()), ids = g.pieces.flatMap((p, i) => p.owner === 'h1_0' && p.s === 0 && p.i > 0 ? [i] : []), b = both({ graph: g }); b.asker.lose('b', ids); b.run(); const dead = new Uint8Array(g.pieces.length); for (const i of ids) dead[i] = 1; const end = settle(g, dead, { tips }).dead; expect(b.got.flat().sort((p, q) => p - q)).toEqual([...end.keys()].filter((i) => end[i])); expect(b.got.length).toBeGreaterThan(1); });
});
