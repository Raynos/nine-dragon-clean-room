// Asks the workers for the crowd's people. Where there are none, or one fails, they are cut here: slower, and still right.
import { HANDS, RANKS } from '../core/hands';
import { SureWorker } from '../core/sure-worker';
import { did } from '../core/works';
import type { Cast, Wanted } from './cut';

/** cut before anybody has asked, by what they were asked for as; each goes to the first who wants just that person */
const early = new Map<string, Promise<Cast | null>>();
/** Begins with these people while their place is still being built: whoever makes a crowd of them there (`cast`) finds them cut, or waits only for the rest */
export function castAhead(list: readonly Wanted[], workers = 2): void {
  const gives = new Map<string, (c: Cast | null) => void>(), all = list.filter((o) => { const k = JSON.stringify(o); if (early.has(k)) return false; early.set(k, new Promise((done) => { gives.set(k, done); })); return true; });
  void cuts(all, (c, n) => gives.get(JSON.stringify(all[n]))!(c), workers).catch((e: unknown) => { console.warn('nobody was cut ahead:', e); for (const g of gives.values()) g(null); });
}
/** whoever nobody has asked for by now is not needed */
export const forgetsAhead = (): void => early.clear();

/** everybody in the list, each handed over as soon as it is cut. Two workers: a laptop has two cores to spare while it loads */
export async function cast(list: readonly Wanted[], have: (c: Cast, n: number) => void, workers = 2): Promise<void> {
  const rest: number[] = [], there: Promise<void>[] = [], late: number[] = [];
  list.forEach((o, n) => { const k = JSON.stringify(o), is = early.get(k); if (!is) { rest.push(n); return; } early.delete(k); there.push(is.then((c) => { if (c) have(c, n); else late.push(n); })); });
  const some = (all: readonly number[]): Promise<void> => cuts(all.map((n) => list[n]!), (c, i) => have(c, all[i]!), workers);
  await Promise.all([...there, some(rest)]); if (late.length) await some(late);
}
async function cuts(list: readonly Wanted[], have: (c: Cast, n: number) => void, workers: number): Promise<void> {
  const here = async (o: Wanted): Promise<Cast> => (await import('./cut')).make(o);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(HANDS.phone ? 1 : workers, list.length) }, async () => {
    let w = typeof Worker === 'undefined' ? null : new SureWorker(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), RANKS.people);
    while (next < list.length) {
      const n = next++;
      const c = w ? await new Promise<Cast | null>((done) => { w!.onmessage = (e: MessageEvent<Cast>) => done(e.data); w!.onerror = (e) => { console.warn(`the crowd is cut without a worker: ${e.message}`); done(null); }; w!.postMessage(list[n]); }) : null;
      if (w && !c) { w.terminate(); w = null; }
      const is = c ?? await here(list[n]); did('people'); have(is, n);
    }
    w?.terminate();
  }));
}
