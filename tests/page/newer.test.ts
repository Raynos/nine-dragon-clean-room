import { expect, test } from 'vitest';
import { begun, Newer, type Site } from '../../pages/one/newer';

const page = (name: string): string => `<head><script type="module" crossorigin src="../assets/${name}"></script><link rel="modulepreload" href="../assets/engine-a.js"></head>`;
type Mine = Site & { rests: number[]; at: number };
const site = (more: Partial<Site> = {}): Mine => { const kept = new Map<string, string>(), s: Mine = { rests: [] as number[], at: 1e9, own: 'one-old.js', page: async () => page('one-new.js'), shelf: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } }, now: () => s.at, rest: async (ms: number) => { s.rests.push(ms); }, ...more }; return s; };

test('it reads the build\'s own name out of a start page, and finds none in one that is not built', () => {
  expect(begun(page('one-CVWOMkM-.js'))).toBe('one-CVWOMkM-.js'); expect(begun('<script type="module" src="./page.ts"></script>')).toBe(null); expect(begun('<h1>404</h1>')).toBe(null);
});

test('a file that is gone opens the page again once a newer one is there, and only when nothing has gone on for a moment', async () => {
  const is = new Newer(site()); expect(is.tick(1, true)).toBe(false); await is.missed(); expect(is.due).toBe(true);
  expect(is.tick(1, true)).toBe(false); expect(is.tick(5, false)).toBe(false); expect(is.tick(1, true)).toBe(false); expect(is.tick(1, true)).toBe(true); expect(is.tick(9, true)).toBe(false);
});

test('without a network, with a busy server, with the same version or on a page that is not built it leaves him alone', async () => {
  for (const more of [{ page: async () => { throw new Error('no network'); } }, { page: async () => '<h1>503</h1>' }, { page: async () => page('one-old.js') }, { own: null }] as Partial<Site>[]) { const is = new Newer(site(more)); await is.missed(); expect(is.due).toBe(false); expect(is.tick(9, true)).toBe(false); }
});

test('the new page may come a little after the old files have gone', async () => {
  let n = 0; const s = site({ page: async () => page(++n < 3 ? 'one-old.js' : 'one-new.js') }), is = new Newer(s); await is.missed(); expect(is.due).toBe(true); expect(s.rests).toEqual([20000, 60000]);
});

test('never twice in a row, also in the page that has opened again, and never if it can\'t remember that', async () => {
  const s = site(), first = new Newer(s); await first.missed(); expect(first.takes()).toBe(true);
  const second = new Newer(s); s.at += 60_000; await second.missed(); expect(second.due).toBe(false); s.at += 600_000; await second.missed(); expect(second.due).toBe(true);
  const deaf = new Newer(site({ shelf: { getItem: () => null, setItem: () => { throw new Error('full'); } } })); await deaf.missed(); expect(deaf.tick(9, true)).toBe(false);
});
