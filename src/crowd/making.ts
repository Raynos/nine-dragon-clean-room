// Asks the workers for the crowd's people. Where there are none, or one fails, they are cut here: slower, and still right.
import type { Cast, Wanted } from './cut';

/** everybody in the list, each handed over as soon as it is cut. Two workers: a laptop has two cores to spare while it loads */
export async function cast(list: readonly Wanted[], have: (c: Cast, n: number) => void, workers = 2): Promise<void> {
  const here = async (o: Wanted): Promise<Cast> => (await import('./cut')).make(o);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(workers, list.length) }, async () => {
    let w = typeof Worker === 'undefined' ? null : new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    while (next < list.length) {
      const n = next++;
      const c = w ? await new Promise<Cast | null>((done) => { w!.onmessage = (e: MessageEvent<Cast>) => done(e.data); w!.onerror = (e) => { console.warn(`the crowd is cut without a worker: ${e.message}`); done(null); }; w!.postMessage(list[n]); }) : null;
      if (w && !c) { w.terminate(); w = null; }
      have(c ?? await here(list[n]), n);
    }
    w?.terminate();
  }));
}
