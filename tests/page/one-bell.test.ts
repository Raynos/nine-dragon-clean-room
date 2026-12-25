import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

/** the script in the head of the page, as it is, in a browser of paper */
const START = /<script>\s*([\s\S]*?)<\/script>/.exec(readFileSync(resolve(import.meta.dirname, '../../pages/one/index.html'), 'utf8'))![1];
const page = (kept: Record<string, string> = {}, fetch: () => Promise<unknown> = () => new Promise(() => {}), titled = false) => {
  const root = { dataset: {} as Record<string, string> }, wait = { textContent: '', kids: 0, querySelector() { return this.kids ? {} : null; }, append() { this.kids++; } }, log = { reloads: 0 }; let fails: (e: { target: unknown }) => void = () => {}, file: (n: number) => void = () => {};
  const shelf = { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => { kept[k] = v; }, removeItem: (k: string) => { delete kept[k]; } }, window: Record<string, unknown> = { fetch };
  class Watch { constructor(f: (l: { getEntries(): unknown[] }) => void) { file = (n) => f({ getEntries: () => Array(n).fill(0) }); } observe(): void {} }
  new Function('window', 'document', 'sessionStorage', 'navigator', 'location', 'addEventListener', 'PerformanceObserver', START)(window, { documentElement: root, body: { classList: { contains: (c: string) => c === 'titled' && titled } }, getElementById: (id: string) => (id === 'wait' ? wait : null), createElement: () => ({}), hidden: false }, shelf, { onLine: true }, { reload: () => log.reloads++ }, (type: string, f: typeof fails) => { if (type === 'error') fails = f; }, Watch);
  return { root, window, wait, log, kept, fails: (target: unknown) => { fails({ target }); }, file: (n = 1) => file(n) };
};
const s = (n: number) => vi.advanceTimersByTimeAsync(n * 1000);
beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });

it('leaves a page alone that goes on, however slowly and with however many files', async () => {
  const p = page(); for (let i = 0; i < 20; i++) { p.file(50); await s(35); } expect(p.log.reloads).toBe(0);
  for (let i = 0; i < 6; i++) { p.window.works = i + 1; await s(35); p.root.dataset.step = `step ${i}`; await s(35); } expect(p.log.reloads).toBe(0);
});
it('opens it anew when nothing has moved for 40 s, and only once', async () => {
  const p = page(); await s(38); expect(p.log.reloads).toBe(0); await s(5); expect(p.log.reloads).toBe(1);
  const again = page(p.kept); await s(38); expect(again.wait.textContent).toBe(''); await s(60); expect(again.log.reloads).toBe(0); expect(again.wait.textContent).toContain('longer than usual'); expect(again.wait.kids).toBe(1);
});
it('counts a clock that comes late as work, and waits for whoever has to answer', async () => {
  const p = page(), now = vi.spyOn(performance, 'now'); let t = 0; now.mockImplementation(() => (t += 6000)); await s(90); expect(p.log.reloads).toBe(0); /* (but not for ever: slow pictures come late too, while a shader hangs) */ await s(60); expect(p.log.reloads).toBe(1); now.mockRestore();
  const q = page(); q.root.dataset.step = 'waits'; await s(300); expect(q.log.reloads).toBe(0);
});
it('forgets it a minute after he has seen the game', async () => {
  const p = page({ 'one.again': '1', 'one.again.bell': '1' }); p.root.dataset.shown = 'yes'; await s(70); expect(p.kept).toEqual({});
});
it('opens it anew for a script or a sheet of its own that did not come, not for one that was only fetched ahead', async () => {
  const p = page(); for (let i = 0; i < 60; i++) p.fails({ tagName: 'LINK', rel: 'modulepreload', href: `https://x.y/assets/lamps-${i}.js` }); await s(20); expect(p.log.reloads).toBe(0);
  for (const own of [{ tagName: 'SCRIPT', src: 'https://x.y/assets/one-a.js' }, { tagName: 'LINK', rel: 'stylesheet', href: 'https://x.y/assets/one-a.css' }]) { const q = page({}, async () => ({ ok: true, status: 200 })); q.fails(own); await s(20); expect(q.log.reloads).toBe(1); }
});
/** which of the page's two beginnings the last script chooses: the title, or straight into the game */
const DECIDES = /(let on, last, again; try \{.*?\} catch \{[^}]*\})/.exec(readFileSync(resolve(import.meta.dirname, '../../pages/one/index.html'), 'utf8'))![1];
const straightIn = (kept: Record<string, string>): boolean => new Function('sessionStorage', `${DECIDES} return again;`)({ getItem: (k: string) => kept[k] ?? null, removeItem: (k: string) => { delete kept[k]; } }) as boolean;
it('shows the title again if it opened itself anew before he pressed Play, and goes straight in if he had', async () => {
  const before = page({}, undefined, true); await s(45); expect(before.log.reloads).toBe(1); expect(straightIn(before.kept)).toBe(false); expect(before.kept['one.again.title']).toBeUndefined();
  const after = page({}, undefined, false); await s(45); expect(after.log.reloads).toBe(1); expect(straightIn(after.kept)).toBe(true);
});
