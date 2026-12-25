// The page of numbers in the settings of a phone: what it says of the visit before, and of this one.
import { afterEach, expect, it } from 'vitest';
import { settingsPage } from '../../src/menu/pages/settings';
import { called, lastSays, lines, minds, Minute, PHONE, Visits } from '../../src/ui/phone-check';

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };
afterEach(() => { PHONE.visits = null; PHONE.draws = null; PHONE.minute = new Minute(); });

it('knows a visit that was cut off from one he left, and how far each got', () => {
  const kept = store(); let t = 0; const opens = (): Visits => new Visits(kept, () => t, () => 640.4);
  const first = opens(); expect(lastSays(first.last).text).toContain('none'); t = 23; first.at('begins'); first.at('place city');
  // (the phone closes it here, without a word)
  t = 0; const second = opens(); expect(lastSays(second.last)).toEqual({ text: 'Cut off while building the streets: 0:23 after opening, 640 MB of graphics counted. The phone may have closed the page.', bad: true });
  t = 40; second.at('light'); t = 45; second.goesOn(5, true); t = 165; second.goesOn(120, true); second.seen(false);
  const third = opens(); expect(lastSays(third.last)).toEqual({ text: 'Left as it should be: 2:05 of play, 2:45 after opening, 640 MB of graphics counted.', bad: false });
  /* (put away and taken up again is not left) */ third.seen(false); third.seen(true); expect(lastSays(opens().last).bad).toBe(true);
});
it('waits for the store of the saves, and then writes at once, also as the page is taken away', async () => {
  const kept = store(), hears = new Map<string, () => void>(), on = { addEventListener: (e: string, f: () => void) => { hears.set(e, f); } }, doc = { ...on, visibilityState: 'visible', documentElement: { dataset: {} }, body: { classList: { contains: () => false } } }; const before = new Visits(kept, () => 9); before.at('light');
  let comes = (_: typeof kept): void => undefined; const v = minds(doc as never, on as never, new Promise<typeof kept>((done) => { comes = done; })), text = kept.getItem('nine-dragon last visit'); v.at('begins'); expect(kept.getItem('nine-dragon last visit')).toBe(text);
  comes(kept); await Promise.resolve(); await Promise.resolve(); expect(lastSays(v.last).text).toContain('lighting the lamps'); expect(kept.getItem('nine-dragon last visit')).toContain('begins'); hears.get('pagehide')!(); expect(kept.getItem('nine-dragon last visit')).toContain('"is":"away"');
});
it('is not upset by a phone that keeps nothing, or by a note that cannot be read', () => {
  const none = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } }; expect(() => { const v = new Visits(none, () => 1); v.at('begins'); v.seen(false); expect(v.last).toBe(null); }).not.toThrow();
  for (const text of ['{', '7', '{"a":1}']) expect(new Visits({ getItem: () => text, setItem() {} }, () => 1).last).toBe(null);
});
it('has a word for every step the page names', async () => {
  const { readFileSync } = await import('node:fs'), read = (f: string): string => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'), all = [...`${read('pages/one/page.ts')}${read('pages/one/title.ts')}${read('src/look/ready.ts')}`.matchAll(/step\??\.?\(['`]([a-z]+)/g)].map((m) => m[1]!);
  expect(all.length).toBeGreaterThan(8); for (const s of all) expect(called(s), s).not.toBe(s);
});
it('counts the pictures of play alone, over a minute at most', () => {
  const m = new Minute(); expect(m.read()).toBe(null); let t = 1000; const plays = (secs: number, ms: number): void => { for (let i = 0; i < (secs * 1000) / ms; i++) m.shown((t += ms), true); };
  plays(30, 25); m.shown((t += 9000), false); plays(10, 50); const r = m.read()!; expect(r.longest).toBe(50); expect(r.slowest).toBeCloseTo(20, 0); expect(r.fps).toBeGreaterThan(30); expect(r.fps).toBeLessThan(40); plays(120, 20); expect(m.read()).toMatchObject({ longest: 20 }); expect(m.read()!.secs).toBeLessThanOrEqual(60.1); expect(m.read()!.fps).toBeCloseTo(50, 0);
});
it('stands in the settings of a phone and not of a computer', () => {
  const has = (): boolean => settingsPage().rows().some((r) => 'go' in r && r.go === 'Phone check'); expect(has()).toBe(false); PHONE.visits = new Visits(store(), () => 65); expect(has()).toBe(true);
  const win = { innerWidth: 390, innerHeight: 844, devicePixelRatio: 3, navigator: { userAgent: 'a phone' } }; expect(lines(win).now.join('\n')).toContain('Nothing is drawn yet');
  PHONE.draws = { backend: { isWebGPUBackend: true }, domElement: { width: 585, height: 1266 }, info: { memory: { total: 640e6 } } }; const said = lines(win).now.join('\n'); for (const s of ['WebGPU, 585 x 1266', '390 x 844 at 3', 'Graphics memory: 640 MB', 'Open for 1:05', 'a phone']) expect(said).toContain(s);
});
