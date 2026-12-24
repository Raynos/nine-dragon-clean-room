// Opened again in the middle of a mission he saw plain black, up to 20 s of it, and sometimes the city before that (24 December 2026). Now the loading screen stays
// until the beat is there and its first picture whole, and nobody waits for ever.
import { expect, test } from 'vitest';
import { amidst, DARK, lacking, NEARLY, STANDS, UntilThere, type Coming } from '../../pages/one/until-there';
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
