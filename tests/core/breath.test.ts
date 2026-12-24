// One purse for all long work: ten kits that come at once take their few milliseconds a picture together, not each, and a body has a picture for itself (src/core/breath.ts).
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

/** a page whose pictures come when the test says so, and a clock that goes only while somebody works */
let now = 0, waits: (() => void)[] = [];
const page = { documentElement: { dataset: { shown: 'yes' as string | undefined } } };
beforeEach(() => { now = 0; waits = []; page.documentElement.dataset.shown = 'yes'; vi.resetModules(); vi.stubGlobal('document', page); vi.stubGlobal('requestAnimationFrame', (f: () => void) => waits.push(f)); vi.spyOn(performance, 'now').mockImplementation(() => now); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const picture = async (): Promise<number> => { now += 16; const from = now; for (const f of waits.splice(0)) f(); for (let i = 0; i < 12; i++) await new Promise((r) => { setImmediate(r); }); return now - from; };
/** steps of 1 ms each */
function* work(steps: number): Generator<undefined, string> { for (let i = 0; i < steps; i++) { now += 1; yield; } return 'done'; }

it('gives ten works that come at once a few milliseconds a picture together, and ends them all', async () => {
  const { between } = await import('../../src/core/breath'); let done = 0; for (let i = 0; i < 10; i++) void between(work(6)).then(() => done++);
  const took: number[] = []; for (let i = 0; i < 60 && done < 10; i++) took.push(await picture()); expect(done).toBe(10); expect(Math.max(...took)).toBeLessThanOrEqual(8); expect(took.reduce((a, b) => a + b, 0)).toBe(60);
});
it('puts one body at a time into a picture, and none beside a new shader', async () => {
  const { turn, takes, full } = await import('../../src/core/breath'); let made = 0; for (let i = 0; i < 3; i++) void turn().then(() => { made++; now += 20; });
  expect(full()).toBe(true); takes(); await picture(); expect(made).toBe(0); await picture(); expect(made).toBe(1); await picture(); expect(made).toBe(2); await picture(); expect(made).toBe(3); expect(full()).toBe(false);
});
it('does everything at once while the cover lies over it, and goes on so for what began in play', async () => {
  const { between, turn } = await import('../../src/core/breath'); page.documentElement.dataset.shown = undefined; expect(await between(work(500))).toBe('done'); await turn();
  page.documentElement.dataset.shown = 'yes'; let done = 0; for (let i = 0; i < 4; i++) void between(work(300)).then(() => done++); await picture(); expect(done).toBe(0); page.documentElement.dataset.shown = undefined; await picture(); expect(done).toBe(4);
});
it('hands on what goes wrong, and the others go on', async () => {
  const { between } = await import('../../src/core/breath'); const bad = between((function* (): Generator<undefined, void> { yield; throw new Error('no file'); })()).catch((e: Error) => e.message), good = between(work(2)); for (let i = 0; i < 4; i++) await picture(); expect(await bad).toBe('no file'); expect(await good).toBe('done');
});

it('does the rest of a work at once for somebody who needs it now, and does nothing of it twice', async () => {
  const { Slowly } = await import('../../src/core/breath'); let steps = 0; const s = new Slowly((function* () { for (let i = 0; i < 40; i++) { steps++; now += 1; yield; } return 'body'; })()), soon = s.soon();
  await picture(); await picture(); expect(s.is).toBeUndefined(); expect(steps).toBeGreaterThan(3); expect(steps).toBeLessThan(20);
  expect(s.now()).toBe('body'); expect(steps).toBe(40); expect(s.now()).toBe('body'); await picture(); await picture(); expect(await soon).toBe('body'); expect(steps).toBe(40);
});

it('does a list in its order and whole, and cuts only a long one', async () => {
  const { some } = await import('../../src/core/breath'), did: number[] = [], cuts: number[] = [], list = [1, 2, 3, 4, 5, 6, 7], work = some(list, (n) => { did.push(n); now += 5; }); while (!work.next().done) cuts.push(did.length); expect(did).toEqual(list); expect(cuts).toEqual([3, 6]);
  expect(some(list, () => { now += 1; }).next().done).toBe(true);
});

it('lets small pieces share a picture,and gives more of it where pictures are long', async () => {
  const { turn } = await import('../../src/core/breath'); /* (the bell for a hidden page rings by real time) */ vi.stubGlobal('setTimeout', () => 0); let made = 0; for (let i = 0; i < 12; i++) void turn().then(() => { made++; now += 1; }); expect(await picture()).toBeLessThanOrEqual(4); expect(made).toBe(4); await picture(); await picture(); expect(made).toBe(12);
  const { between } = await import('../../src/core/breath'); let done = false; void between(work(400)).then(() => { done = true; }); const took: number[] = []; for (let i = 0; i < 60 && !done; i++) { now += 34; took.push(await picture()); } expect(took.at(-2)).toBeGreaterThan(8); expect(Math.max(...took)).toBeLessThanOrEqual(11);
});
