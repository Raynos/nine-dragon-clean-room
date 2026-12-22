// Asks the worker for people's parts. Where there is no worker, or it fails, they are made here: slower, and still right.
import { portrait } from './portrait';
import { fetchHeads } from '../heads/heads';
import { BODIES, LOOKS, type LookId } from './looks';
import type { Made, Order } from './tailor';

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
  heads(url: string): void {
    if (this.worker) this.worker.postMessage({ heads: url });
    else void fetchHeads(url);
  }
  private async here(o: Order): Promise<Made> { if (o.heads) await fetchHeads(o.heads); return (await import('./tailor')).tailor(o); }
}
