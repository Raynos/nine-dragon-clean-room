// Asks the worker for people's parts. Where there is no worker, or it fails, they are made here: slower, and still right.
import { SureWorker } from '../core/sure-worker';
import { Idle } from '../draw/idle';
import { portrait } from './portrait';
import { fetchHeads } from '../heads/heads';
import { BODIES, LOOKS, type LookId } from './looks';
import type { Made, Order } from './tailor';
import { packed, type Packed } from './packed';

type Request = Order & { cached?: boolean };

export type TownTier = keyof typeof BODIES;
/** hero/params.ts, TIERS */
export const kitOf = (t: TownTier): 'npcPhone' | 'npc' => (t === 'phone' ? 'npcPhone' : 'npc');
/** The street's bodies, in the order they are made. The first of each look is a figure too. */
function orders(tier: TownTier): { look: LookId; o: Order; done: Promise<Made> }[] {
  const t = tailoring();
  return (street[tier] ??= BODIES[tier].map((look, i) => {
    const person = portrait(tier, i);
    const o: Order = { key: `${look} ${i}`, tier: kitOf(tier), ...person, ...(person.variation === 0 && { figure: LOOKS[look].props }) };
    return { look, o, done: t.make(o) };
  }));
}
const street: Partial<Record<TownTier, { look: LookId; o: Order; done: Promise<Made> }[]>> = {};
export function warmStreet(tier: TownTier): void { orders(tier); }
export function dressStreet(tier: TownTier): ReturnType<typeof orders> {
  const jobs = orders(tier);
  // After handing these over, release the transferred figures and source
  // heads when their last consumer has built the drawing geometry.
  delete street[tier];
  return jobs;
}
let one: Tailoring | null = null;
/** there is one for the page. It works while other things load. */
export const tailoring = (): Tailoring => (one ??= new Tailoring());

export class Tailoring {
  private readonly waiting = new Map<string, { o: Request; done(m: Made | Packed): void }>();
  private worker: SureWorker | null = null; private broke = typeof Worker === 'undefined';
  private readonly idle = new Idle(() => { if (this.waiting.size) return; this.worker?.terminate(); this.worker = null; });
  constructor() { this.hires(); }
  private hires(): void {
    if (this.broke || this.worker) return;
    const w = (this.worker = new SureWorker(() => new Worker(new URL('./tailor-worker.ts', import.meta.url), { type: 'module' })));
    w.onmessage = ({ data }: MessageEvent<Made | Packed>) => { const x = this.waiting.get(data.key); this.waiting.delete(data.key); if (!this.waiting.size) this.idle.rests(); x?.done(data); };
    w.onerror = (e) => {
      console.warn(`the street's people are made without a worker: ${e.message}`);
      w.terminate(); this.worker = null; this.broke = true;
      for (const { o, done } of this.waiting.values()) void this.here(o).then(done);
      this.waiting.clear();
    };
  }
  make(order: Order): Promise<Made>;
  make(order: Order, cached: true): Promise<Packed>;
  make(order: Order, cached = false): Promise<Made | Packed> {
    const o = cached ? { ...order, cached } : order;
    this.idle.works(); this.hires(); const { worker } = this;
    if (!worker) return this.here(o);
    return new Promise((done) => { this.waiting.set(o.key, { o, done }); worker.postMessage(o); });
  }
  heads(url: string): void {
    this.hires();
    if (this.worker) this.worker.postMessage({ heads: url });
    else void fetchHeads(url);
  }
  private async here(o: Request): Promise<Made | Packed> {
    if (o.heads) await fetchHeads(o.heads);
    const m = await (await import('./tailor')).prepared(o);
    return o.cached ? packed(m) : m;
  }
}
