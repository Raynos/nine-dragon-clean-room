import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';

const root = new URL('../../', import.meta.url), read = (f: string): string => readFileSync(new URL(f, root), 'utf8'), json = (f: string): any => JSON.parse(read(f));
/** loading.ts begins with the page: as much of one as it needs to be read */
const nobody = { classList: { contains: () => false } }; vi.stubGlobal('document', { body: nobody, documentElement: { dataset: {} }, getElementById: () => ({ cloneNode: () => null }) }); vi.stubGlobal('window', {}); vi.stubGlobal('MutationObserver', class { observe(): void {} });
const { curveOf, FIRST, near, ROAD, share, timeOf } = await import('../../pages/one/loading'), { LEVELS, SAYS, TIPS } = await import('../../pages/one/loading-words');

it('only says what the game says already, and nothing that is still before him', () => {
  for (const { say, of, from } of SAYS) { const [m, scene, id] = of.split('/') as [string, string, string], all = json(`story/lines/${m}.json`), s = (all.scenes ?? all) as any, at = Array.isArray(s) ? s.find((x: any) => x.id === scene) : s[scene]; expect(at.lines.find((l: any) => l.id === id)?.text, of).toBe(say); expect(from, of).toBe(Number(m.slice(1)) + (scene === 'street-after' ? 1 : 0)); }
  const forms = json('story/forms.json') as { id: string; name: string; how: string; why: string }[], hints = read('src/play/sword-hints.ts') + read('src/play/first-hints.ts');
  for (const { say, of } of TIPS) { const f = forms.find((x) => `forms/${x.id}` === of); if (!f) { expect(hints, say).toContain(`'${say.replace(/\.$/, '')}'`); continue; } expect(say.toLowerCase()).toContain(`${f.name}: ${f.how} ${f.why}`.toLowerCase()); }
});
it('names the levels every district has', () => {
  for (const d of readdirSync(new URL('src/districts/', root))) { const at = `src/districts/${d}/chart.json`; if (existsSync(new URL(at, root))) expect(LEVELS[d], d).toEqual(json(at).levels); }
});
it('never goes back and never says that all is there because much is', () => {
  let was = -1; for (let n = 0; n <= 900; n += 3) { const is = near(n, 300); expect(is).toBeGreaterThanOrEqual(was); expect(is).toBeLessThanOrEqual(1); was = is; } expect(near(300, 300)).toBeLessThan(.97); expect(near(5, 0)).toBeLessThan(1);
  for (const { of, curve } of [FIRST, ROAD]) { expect(curve).toHaveLength(21); let far = -1; for (let k = 0; k <= 60; k++) { const n = Object.fromEntries(Object.entries(of).map(([p, v]) => [p, (v * k) / 50])) as unknown as typeof of, is = timeOf(share(n, of), curve); expect(is).toBeGreaterThanOrEqual(far); far = is; } }
});
it('learns from a load how the time went', () => {
  const seen = Array.from({ length: 101 }, (_, i) => [i * 100, i < 50 ? i / 500 : .1 + ((i - 50) / 50) * .8] as const), curve = curveOf(seen, 10000); expect(curve).toHaveLength(21); expect(curve[0]).toBe(0);
  for (const i of [20, 40, 60, 80]) expect(timeOf(seen[i]![1], curve)).toBeCloseTo(i / 100, 1);
});
/* (no type check reads them, and one that can't be read leaves the page without a picture, without a title and without a word) */
it('has only scripts in its page that a browser can read', () => {
  const all = [...read('pages/one/index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)]; expect(all.length).toBeGreaterThan(2); for (const [, text] of all) expect(() => new Function(text!)).not.toThrow();
});

it('has a picture of every district, and none that is missing', () => {
  // (the square's is `square`; Lampless Lane has no stop on the map yet, so nobody loads into it)
  const css = read('pages/one/page.css'), without = Object.keys(LEVELS).filter((k) => !css.includes(`data-place="${k}"`)); expect(without).toEqual(['lampless-lane']);
  for (const [, f] of css.matchAll(/url\(\.\/(first\/[^)]+)\)/g)) expect(existsSync(new URL(`pages/one/${f}`, root)), f).toBe(true);
});
