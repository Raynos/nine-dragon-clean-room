import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { importAgain, WAITS, withAgain } from '../../tools/import-again';

const broke = (): TypeError => new TypeError('Failed to fetch dynamically imported module: https://x.y/assets/lamps-DgJHppE6.js');
/** an import that fails so many times, and how often it was asked for */
const script = (fails: number, e: () => unknown = broke) => { const is = { asked: 0, get: async () => { if (is.asked++ < fails) throw e(); return 'here'; } }; return is; };
beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });

it('asks once more for a script that broke off, and no more than it needs', async () => {
  for (const fails of [0, 1, 3]) { const s = script(fails), r = importAgain(s.get, WAITS); await vi.advanceTimersByTimeAsync(5000); expect(await r).toBe('here'); expect(s.asked).toBe(fails + 1); }
});
it('gives up in the end, so that the page can open itself again', async () => {
  const s = script(99), r = importAgain(s.get, WAITS).catch((e: Error) => e.message); await vi.advanceTimersByTimeAsync(13000); expect(await r).toMatch(/dynamically imported/); expect(s.asked).toBe(WAITS.length + 1);
});
it('does not ask again for a script that came and has a fault of its own', async () => {
  const s = script(1, () => new TypeError('x is not a function')); await expect(importAgain(s.get, WAITS)).rejects.toThrow('not a function'); expect(s.asked).toBe(1);
});
it('stands in Vite\'s helper, and says so when that has changed', () => {
  const is = withAgain('function preload(baseModule) { return baseModule().catch(handlePreloadError); }'); expect(is).toContain('importAgain(baseModule, [200,1000,3000,8000]).catch(handlePreloadError)'); expect(() => new Function(is)).not.toThrow();
  expect(() => withAgain('something else')).toThrow(/has changed/);
});
