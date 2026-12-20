// Asks the worker for people's parts. Where there is no worker, or it fails, they are made here: slower, and still right.
import { cut } from './clothes';
import { fetchHeads } from '../heads/heads';
import { BODIES, LOOKS, type LookId, type LookSpec } from './looks';
import type { Made, Order } from './tailor';

export type TownTier = keyof typeof BODIES;
/** hero/params.ts, TIERS */
export const kitOf = (t: TownTier): 'npcPhone' | 'npc' => (t === 'phone' ? 'npcPhone' : 'npc');
/** The street's bodies, in the order they are made. The first of each look is a figure too. */
export function orders(tier: TownTier): { look: LookId; o: Order; done: Promise<Made> }[] {
  const seen = new Set<LookId>(), t = tailoring();
  return (street[tier] ??= BODIES[tier].map((look, i) => {
    const l: LookSpec = LOOKS[look], first = !seen.has(look), seed = l.seed + (first ? 0 : 1000 * i);
    seen.add(look);
    const o: Order = { key: `${look} ${i}`, seed, tier: kitOf(tier), params: { sex: l.sex, age: l.age, ...(l.height && { height: l.height }), ...l.more }, outfit: cut(l.seed, l.age, { ...l, work: look }), ...(first && { figure: l.props }) };
    return { look, o, done: t.make(o) };
  }));
}
const street: Partial<Record<TownTier, { look: LookId; o: Order; done: Promise<Made> }[]>> = {};
let one: Tailoring | null = null;
/** there is one for the page. Call orders() early: it works while other things load */
export const tailoring = (): Tailoring => (one ??= new Tailoring());

class Tailoring {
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
  private async here(o: Order): Promise<Made> { if (o.heads) await fetchHeads(o.heads); return (await import('./tailor')).tailor(o); }
}
