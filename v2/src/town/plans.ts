// Everybody's whole day, worked out in a worker. Ask early: it takes a second or two, and the page loads other things meanwhile.
import type { TownPlan } from './plan';

let asked: Promise<TownPlan[]> | null = null;
/** the plans of every District that has a life (life.ts); none, with a warning, if the worker fails: a street with nobody in it is still a street */
export function plans(): Promise<TownPlan[]> {
  return (asked ??= new Promise((done) => {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), all: TownPlan[] = [], end = (): void => { worker.terminate(); done(all); };
    worker.onmessage = ({ data }: MessageEvent<TownPlan | null>) => { if (data) all.push(data); else end(); };
    worker.onerror = (e) => { console.warn(`the town has no people: ${e.message}`); end(); };
  }));
}
