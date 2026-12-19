// Asks the worker for people's parts. Where there is no worker, or it fails, they are made here: slower, and still right.
import type { Made, Order } from './tailor';

export class Tailoring {
  private readonly waiting = new Map<string, { o: Order; done(m: Made): void }>();
  private worker: Worker | null = null;
  constructor() {
    if (typeof Worker === 'undefined') return;
    const w = (this.worker = new Worker(new URL('./tailor-worker.ts', import.meta.url), { type: 'module' }));
    w.onmessage = ({ data }: MessageEvent<Made>) => { const x = this.waiting.get(data.key); this.waiting.delete(data.key); x?.done(data); };
    w.onerror = (e) => {
      console.warn(`the street's people are made without a worker: ${e.message}`);
      w.terminate(); this.worker = null;
      for (const { o, done } of this.waiting.values()) void this.here(o).then(done);
      this.waiting.clear();
    };
  }
  make(o: Order): Promise<Made> {
    const { worker } = this;
    if (!worker) return this.here(o);
    return new Promise((done) => { this.waiting.set(o.key, { o, done }); worker.postMessage(o); });
  }
  private async here(o: Order): Promise<Made> { return (await import('./tailor')).tailor(o); }
}
