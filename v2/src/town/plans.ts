// Everybody's whole day, worked out in a worker. Ask early: it takes a second or two, and the page loads other things meanwhile.
import type { TownPlan } from './plan';

const work = (worker: Worker): Promise<TownPlan[]> => new Promise((done) => {
  const all: TownPlan[] = [], end = (): void => { worker.terminate(); done(all); };
  worker.onmessage = ({ data }: MessageEvent<TownPlan | null>) => { if (data) all.push(data); else end(); };
  worker.onerror = (e) => { console.warn(`the town has no people: ${e.message}`); end(); };
});
let asked: Promise<TownPlan[]> | null = null;
/** the plans of every District of the city off the plan that has a life (life.ts); none, with a warning, if the worker fails: a street with nobody in it is still a street */
export const plans = (): Promise<TownPlan[]> => (asked ??= work(new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })));
let settled: Promise<TownPlan[]> | null = null;
/** and of every hand-built place that says who is where (places.ts), on the ground of that file */
export const settlers = (groundFile: string, stack = false): Promise<TownPlan[]> => (settled ??= (() => {
  const w = new Worker(new URL('./settle-worker.ts', import.meta.url), { type: 'module' }), all = work(w);
  w.postMessage({ url: new URL(groundFile, location.href).href, stack });
  return all;
})());
