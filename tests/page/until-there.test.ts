// Opened again in the middle of a mission he saw plain black, up to 20 s of it, and sometimes the city before that (24 December 2026). Now the loading screen stays
// until the beat is there and its first picture whole, and nobody waits for ever.
import { expect, test, vi } from 'vitest';
import { amidst, awake, Breaks, DARK, inIt, lacking, NEARLY, STANDS, UntilThere, type Coming } from '../../pages/one/until-there';
import beatPart from '../../src/zone/parts/beat';
import { Beats } from '../../src/zone/stories/beats';
import type { Playing } from '../../pages/one/types';

const rest = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); }), beat = (): Playing => ({ hands: 'all', tick: () => 'on', stop() {} });
const walk: Playing = { ...beat(), roams: true };
/** a page whose beat comes when `o.missing` is no longer so */
const page = (o: { missing: boolean; whole?: Promise<unknown> }, longest?: number): { told: string[]; until: UntilThere } => {
  const told: string[] = [], until = new UntilThere({ lacks: () => o.missing, gone: () => false, shows: () => { told.push('screen'); }, whole: () => { told.push('whole'); return o.whole ?? Promise.resolve(); }, gives: () => { told.push('gives'); o.missing = false; } }, longest); return { told, until };
};

test('a beat that is still being made is missing, and one that is there is not', async () => {
  let made = (_p: Playing): void => undefined; const all = new Beats([{ id: 'one', dark: true, start: () => new Promise<Playing>((r) => { made = r; }) }]), p = all.playing as Coming;
  expect(lacking(p, false)).toBe(true); expect(p.black).toBe(true); made(beat()); await rest(0); expect(lacking(p, false)).toBe(false); expect(lacking(p, true)).toBe(false); p.stop();
});
test('he only walks about: something is missing only if he was in the middle of a mission', () => { expect(lacking(walk, false)).toBe(false); expect(lacking(walk, true)).toBe(true); expect(lacking(null, true)).toBe(true); });
test('a beat that is given up breaks at the next tick, and one that is there cannot be given up', async () => {
  const never = new Beats([{ id: 'one', start: () => new Promise<Playing>(() => undefined) }]).playing as Coming; never.breaks!(new Error('not there')); expect(lacking(never, false)).toBe(false); expect(() => never.tick(1 / 60)).toThrow('not there');
  const there = new Beats([{ id: 'one', start: beat }]).playing as Coming; there.breaks!(new Error('no')); expect(there.tick(1 / 60)).toBe('on'); there.stop();
});
test('the mission he is in the middle of is known by its mark, as long as it is on', () => {
  const visit = (at: Record<string, string>, on: string[]): Parameters<typeof amidst>[0] => ({ quests: { on: (id: string) => on.includes(id) }, file: { mine: { get: (p: unknown) => (p === beatPart ? { at } : null) } } }) as unknown as Parameters<typeof amidst>[0];
  expect(amidst(visit({ m2: 'burnt', 'm2 amid': 'yes' }, ['m2']))).toBe('m2'); expect(amidst(visit({ m2: 'burnt', 'm2 amid': 'yes' }, []))).toBeNull(); expect(amidst(visit({ m2: 'burnt' }, ['m2']))).toBeNull();
});
test('a short wait shows no loading screen, a long one does; the beat rests until its picture is whole', async () => {
  const quick = { missing: true }, a = page(quick), first = a.until.waits(); quick.missing = false; expect(await first).toBe(true); expect(a.told).toEqual(['whole']);
  let done = (): void => undefined; const slow = { missing: true, whole: new Promise<void>((r) => { done = r; }) }, b = page(slow), waits = b.until.waits(); expect(b.until.rests).toBe(false); await rest(DARK + 60); expect(b.told).toEqual(['screen']);
  slow.missing = false; expect(b.until.rests).toBe(true); expect(await b.until.waits()).toBe(false); await rest(40); expect(b.until.on).toBe(true); done(); await waits; expect(b.until.rests).toBe(false); expect(b.told).toEqual(['screen', 'whole']);
});
test('a beat that is there soon has a moment more for its picture, and a screen that stands does not flash', async () => {
  let done = (): void => undefined; const o = { missing: true, whole: new Promise<void>((r) => { done = r; }) }, a = page(o), waits = a.until.waits(); o.missing = false; await rest(DARK + 60); expect(a.told).toEqual(['whole']); await rest(NEARLY - DARK + 60); expect(a.told).toEqual(['whole', 'screen']);
  const t = performance.now(); done(); await waits; expect(performance.now() - t).toBeGreaterThan(STANDS - 250);
});
test('nothing is missing: nobody waits', async () => { const a = page({ missing: false }); expect(await a.until.waits()).toBe(false); expect(a.told).toEqual([]); });
test('what never comes is given up, and nobody waits for a picture of it', async () => { const a = page({ missing: true }, 80); await a.until.waits(); expect(a.told).toEqual(['gives']); expect(a.until.on).toBe(false); const b = page({ missing: true }, 80); expect(await b.until.under()).toBe(false); });
test('a page that stands still in the background gives nothing up: only the time it is awake counts', async () => {
  let hidden = true; vi.stubGlobal('document', { get hidden() { return hidden; } });
  try {
    const o = { missing: true }, a = page(o, 150), waits = a.until.waits(); await rest(400); expect(a.told).not.toContain('gives'); /* (he looks again, and it comes) */ hidden = false; await rest(40); o.missing = false; await waits; expect(a.told).toContain('whole'); expect(a.told).not.toContain('gives');
    /* frozen: no clock of the page runs, and the time jumps */ const t = performance.now(), jumps = vi.spyOn(performance, 'now'); let past = false; void awake(400).then(() => { past = true; }); await rest(20); jumps.mockImplementation(() => t + 60000); await rest(150); expect(past).toBe(false); jumps.mockRestore();
  } finally { vi.unstubAllGlobals(); }
});
test('a part that breaks at its beginning again and again is given up after 40 s, and one that broke now and then is not', () => {
  const b = new Breaks(); let n = 0; const at: number[] = []; for (let t = 0; t < 100; t += 0.5) if (b.tick(t, t % 3 === 0 ? ++n : n, false)) at.push(t); expect(at).toEqual([42, 87]); expect(b.tries(100)).toBe(true); expect(b.tries(110)).toBe(false);
  const far = new Breaks(); for (let i = 1; i < 20; i++) expect(far.tick(i * 60, i, false)).toBe(false); /* (it came in between) */ const came = new Breaks(); for (let i = 1; i < 60; i++) { expect(came.tick(i * 2, i, false)).toBe(false); came.tick(i * 2 + 1, i, i % 10 === 0); }
});
test('he is in a part only when it is there', () => { const all = new Beats([{ id: 'one', start: () => new Promise<Playing>(() => undefined) }]); expect(inIt(all.playing)).toBe(false); expect(inIt(walk)).toBe(false); expect(inIt(beat())).toBe(true); expect(inIt(null)).toBe(false); all.playing.stop(); });
