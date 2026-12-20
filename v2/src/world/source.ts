// The city as core/stream.ts asks for it: cells made in a worker. Near cells go first; the far shells, which
// only show the walls across a canyon, wait until nothing near is wanted.
import type { STORY } from '../city/plan';
import type { CellId } from '../core/space';
import type { CellSource } from '../core/stream';
import type { LiveCell } from './generate';
import type { CellMesh } from './mesh';
import type { Answer, Ask } from './worker';

interface Job { ask: Ask; done(a: Answer): void; fail(e: unknown): void; gone: boolean }

const builder = (): Worker => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
let early: Worker | null = null;
/** start the worker now, for the source that is made later */
export function wake(): void { early ??= builder(); }

export class CitySource implements CellSource {
  /** how long the worker took for a cell: the worst, and the last */
  worst = { id: '' as string, ms: 0 };
  made = 0;
  private readonly worker = early ?? builder();
  private near: Job[] = [];
  private far: Job[] = [];
  private busy: Job | null = null;

  constructor(readonly state: keyof typeof STORY) {
    early = null;
    this.worker.onmessage = ({ data }: MessageEvent<Answer>) => {
      const j = this.busy;
      this.busy = null;
      if (this.made++ > 0 && !data.far && data.ms > this.worst.ms) this.worst = { id: data.id, ms: data.ms }; // (the first one warms up)
      if (j && !j.gone) j.done(data);
      this.next();
    };
    this.worker.onerror = (e) => { const j = this.busy; this.busy = null; j?.fail(new Error(e.message)); this.next(); };
  }
  has(): boolean { return true; }
  load(id: CellId, stop: AbortSignal): Promise<LiveCell> {
    return new Promise((done, fail) => {
      const job: Job = { ask: { id, state: this.state, far: false }, done: (a) => { if (!a.far) done(a.cell); }, fail, gone: false };
      stop.addEventListener('abort', () => { job.gone = true; this.near = this.near.filter((j) => j !== job); fail(new Error('called off')); }, { once: true });
      this.near.push(job);
      this.next();
    });
  }
  shell(id: CellId): Promise<CellMesh> {
    return new Promise((done, fail) => { this.far.push({ ask: { id, state: this.state, far: true }, done: (a) => { if (a.far) done(a.mesh); }, fail, gone: false }); this.next(); });
  }
  private next(): void {
    if (this.busy) return;
    this.busy = this.near.shift() ?? this.far.shift() ?? null;
    if (this.busy) this.worker.postMessage(this.busy.ask);
  }
}
