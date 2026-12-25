// The computed sounds of the first mission (made.ts), begun as soon as the page opens and handed over when a beat wants them.
// Without a worker, or when it fails, each is computed where it is asked for, as before.
import { RANKS } from '../core/hands';
import { SureWorker } from '../core/sure-worker';
import { MADE, type MadeId } from './made';

type Mono = ReturnType<(typeof MADE)[MadeId]>;
export class MadeAhead {
  private readonly coming = new Map<MadeId, Promise<Mono>>();
  constructor(ids: readonly MadeId[], /** for tests */ open: (() => Worker) | null = typeof Worker === 'undefined' ? null : () => new Worker(new URL('./made-worker.ts', import.meta.url), { type: 'module' })) {
    if (!open || !ids.length) return;
    let w: SureWorker;
    try { w = new SureWorker(open, RANKS.sounds); } catch (e) { console.warn('the first mission\'s sounds are computed without a worker', e); return; }
    const waiting = new Map<MadeId, (x: Mono) => void>();
    w.onmessage = ({ data: { id, x } }: MessageEvent<{ id: MadeId; x: Mono }>) => { waiting.get(id)?.(x); waiting.delete(id); if (!waiting.size) w.terminate(); };
    w.onerror = (e) => { console.warn(`the first mission's sounds are computed without a worker: ${e.message}`); w.terminate(); for (const id of waiting.keys()) this.coming.delete(id); for (const [id, done] of waiting) done(MADE[id]()); waiting.clear(); };
    for (const id of ids) { this.coming.set(id, new Promise((done) => { waiting.set(id, done); })); w.postMessage(id); }
  }
  /** each is asked for once: it is not kept here after that */
  async take(id: MadeId): Promise<Mono> { const x = this.coming.get(id); this.coming.delete(id); return x ?? MADE[id](); }
}
