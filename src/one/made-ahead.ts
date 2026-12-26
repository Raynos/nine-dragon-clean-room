// The computed sounds of the first mission (made.ts), made in a worker before a beat wants them: its drums begin within a twentieth of a second. They are 6.6 MB, and they lay
// on the page from its opening on, also for whoever had that mission behind him. So they are begun as that mission is; another place that wants one of them has it made then.
// Without a worker, or when it fails, each is computed where it is asked for, as before.
import { RANKS } from '../core/hands';
import { SureWorker } from '../core/sure-worker';
import { MADE, type MadeId } from './made';

type Mono = ReturnType<(typeof MADE)[MadeId]>;
export class MadeAhead {
  private readonly coming = new Map<MadeId, Promise<Mono>>();
  /** it failed once: nobody waits for another */ private broken = false;
  constructor(private readonly ids: readonly MadeId[], /** for tests */ private readonly open: (() => Worker) | null = typeof Worker === 'undefined' ? null : () => new Worker(new URL('./made-worker.ts', import.meta.url), { type: 'module' })) {}
  /** its mission is about to begin: all of them, but for those that are under way */
  begins(ids: readonly MadeId[] = this.ids): void {
    const { open } = this, mine = ids.filter((id) => !this.coming.has(id)); if (!open || this.broken || !mine.length) return;
    let w: SureWorker;
    try { w = new SureWorker(open, RANKS.sounds); } catch (e) { console.warn('the first mission\'s sounds are computed without a worker', e); return; }
    const waiting = new Map<MadeId, (x: Mono) => void>();
    w.onmessage = ({ data: { id, x } }: MessageEvent<{ id: MadeId; x: Mono }>) => { waiting.get(id)?.(x); waiting.delete(id); if (!waiting.size) w.terminate(); };
    w.onerror = (e) => { this.broken = true; console.warn(`the first mission's sounds are computed without a worker: ${e.message}`); w.terminate(); for (const id of waiting.keys()) this.coming.delete(id); for (const [id, done] of waiting) done(MADE[id]()); waiting.clear(); };
    for (const id of mine) { this.coming.set(id, new Promise((done) => { waiting.set(id, done); })); w.postMessage(id); }
  }
  /** each is asked for once: it is not kept here after that */
  async take(id: MadeId): Promise<Mono> { this.begins([id]); const x = this.coming.get(id); this.coming.delete(id); return x ?? MADE[id](); }
}
