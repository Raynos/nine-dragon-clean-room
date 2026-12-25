import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

/** the script in the head of the page, as it is, in a browser of paper: what does it ask the browser for, and how? */
const START = /<script>\s*([\s\S]*?)<\/script>/.exec(readFileSync(resolve(import.meta.dirname, '../../pages/one/index.html'), 'utf8'))![1];
type How = { cache?: string; method?: string; headers?: unknown };
const page = (answers: number[], had = 0) => {
  const asked: { url: string; cache: string; how?: How }[] = [], gone: string[] = [];
  const window: Record<string, unknown> = { fetch: async (what: string | URL | Request, how?: How) => { const url = String((what as Request).url ?? what); asked.push({ url, cache: how?.cache ?? 'default', how }); const status = answers.shift() ?? 200; if (!status) throw new TypeError('Failed to fetch'); return { url, status: Math.abs(status), ok: status < 300, headers: { 'content-type': 'x/y' }, blob: async () => { /* (-200: it breaks off in the middle) */ if (status < 0) throw new TypeError('network error'); return new Blob(['all of it']); } }; } };
  new Function('window', 'document', 'sessionStorage', 'navigator', 'location', 'addEventListener', 'dispatchEvent', 'PerformanceObserver', START)(window, { documentElement: { dataset: {} }, getElementById: () => null, hidden: false },
    { getItem: (k: string) => (k === 'one.again' && had ? String(had) : null), setItem() {}, removeItem() {} }, { onLine: true }, { reload() {} }, () => {}, (e: Event) => { gone.push(e.type); }, class { observe(): void {} });
  return { asked, gone, fetch: window.fetch as (what: unknown, how?: How) => Promise<{ status: number }> };
};
const SITE = 'https://x.y/game/next', HAIR = `${SITE}/assets/hair-B7JVMFwF.bin`;
beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });

it('takes whatever is named by its content out of the store', async () => {
  for (const url of [HAIR, `${SITE}/assets/rock-dark.relief-BKW_mq-p.ktx2`, `${SITE}/assets/head--8XyLRdR.json`, `${SITE}/assets/physics-17cfa80e.wasm`, `${SITE}/films/878defec-a805d49a.city.gz`, `${SITE}/films/878defec-a805d49a.city.v1.gz`, new URL(HAIR), new Request(HAIR, { headers: { a: 'b' } })]) {
    const p = page([200]); await p.fetch(url); expect(p.asked.map((a) => a.cache), String(url)).toEqual(['force-cache']);
  }
});
it('asks the server for everything else as before', async () => {
  for (const url of ['/game/', `${SITE}/kept.json`, `${SITE}/films/k14-drains-3.mp4`, `${SITE}/assets/walk-0.js`, 'http://localhost:47353/@fs/src/faces/heads/zhen/hair.bin']) { const p = page([200]); await p.fetch(url); expect(p.asked.map((a) => a.cache), url).toEqual(['default']); }
  const p = page([200, 200]); await p.fetch(HAIR, { cache: 'no-store' }); await p.fetch(HAIR, { method: 'HEAD' }); expect(p.asked.map((a) => a.cache)).toEqual(['no-store', 'default']);
});
it('does not keep an answer that was no file, and says so when the file is really gone', async () => {
  const p = page([404, 200]); expect((await p.fetch(HAIR)).status).toBe(200); expect(p.asked.map((a) => a.cache)).toEqual(['force-cache', 'reload']); expect(p.gone).toEqual([]);
  const q = page([404, 404]); expect((await q.fetch(HAIR)).status).toBe(404); expect(q.gone).toEqual(['filegone']);
});
it('waits and asks again while the server is busy, and keeps what the caller said', async () => {
  const p = page([503, 200]), r = p.fetch(HAIR, { headers: { a: 'b' } }); await vi.advanceTimersByTimeAsync(1000); expect((await r).status).toBe(200); expect(p.asked.map((a) => a.cache)).toEqual(['force-cache', 'reload']); expect(p.asked[0]!.how!.headers).toEqual({ a: 'b' });
});
it('asks four times for a file that is refused (503, 429) or breaks off, after 1, 3 and 8 s, and once for one that comes or is not there', async () => {
  for (const no of [503, 429, 0]) { const p = page([no, no, no, 200]), r = p.fetch(HAIR); for (const [ms, asked] of [[0, 1], [1000, 2], [2900, 2], [100, 3], [7900, 3], [100, 4]] as const) { await vi.advanceTimersByTimeAsync(ms); expect(p.asked, `${no}`).toHaveLength(asked); } expect((await r).status).toBe(200); }
  const p = page([200]); await p.fetch(`${SITE}/kept.json`); expect(p.asked).toHaveLength(1); const q = page([404]); expect((await q.fetch(`${SITE}/kept.json`)).status).toBe(404); expect(q.asked).toHaveLength(1);
});
it('asks again for a file that breaks off in the middle, and gives it whole', async () => {
  const p = page([-200, -200, 200]), r = p.fetch(HAIR) as Promise<Response>; await vi.advanceTimersByTimeAsync(3999); expect(p.asked).toHaveLength(2); await vi.advanceTimersByTimeAsync(1); expect(p.asked).toHaveLength(3); const got = await r; expect(got.url).toBe(HAIR); expect(got.headers.get('content-type')).toBe('x/y'); expect(await got.text()).toBe('all of it');
});
it('fetches all of it anew after two starts that failed, and leaves a browser without a memory alone', async () => {
  const p = page([200], 2); await p.fetch(HAIR); expect(p.asked[0]!.cache).toBe('reload'); const q = page([200], 9); await q.fetch(HAIR); expect(q.asked[0]!.cache).toBe('default');
});
