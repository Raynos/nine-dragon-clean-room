// What money buys. A few things from a few people, each one felt: a keener blade, a coat that takes more, a bun that
// gets you up where you fell. A ware says what it does now and what it would do, in numbers, so nobody has to guess.
import type { PersonId } from '../quests/people';
import { EDGE, type ProgressSave } from './progress';

export type WareId = 'edge' | 'lining' | 'bun';
export interface Ware {
  id: WareId; name: string; what: string;
  /** null: there is no more of it */
  price(p: ProgressSave): number | null;
  /** as it is, and as it would be */
  now(p: ProgressSave): string; then(p: ProgressSave): string;
  take(p: ProgressSave): void;
}
/** health each lining adds, and the most buns a pocket holds */
export const LINING = 15, POCKET = 2;
const LININGS = [45, 100, 180] as const, BUN = 15;
const more = (n: number): string => `+${n} health`;

export const WARES: Record<WareId, Ware> = {
  edge: {
    id: 'edge', name: 'Whetstone', what: 'Every cut lands harder.',
    price: (p) => EDGE.price[p.edge] ?? null,
    now: (p) => `Edge ${p.edge}`, then: (p) => `Edge ${p.edge + 1}`,
    take: (p) => { p.edge++; },
  },
  lining: {
    id: 'lining', name: 'Quilted lining', what: 'Sewn into the coat. You can take more.',
    price: (p) => LININGS[p.lining] ?? null,
    now: (p) => more(p.lining * LINING), then: (p) => more((p.lining + 1) * LINING),
    take: (p) => { p.lining++; },
  },
  bun: {
    id: 'bun', name: 'Hot bun', what: 'Keep it in a pocket. Fall, and it gets you up where you are.',
    price: (p) => (p.buns < POCKET ? BUN : null),
    now: (p) => `${p.buns} in your pocket`, then: (p) => `${p.buns + 1} in your pocket`,
    take: (p) => { p.buns++; },
  },
};
/** who sells what */
export const SELLERS: Partial<Record<PersonId, readonly WareId[]>> = { seven: ['edge', 'lining', 'bun'] };

/** pays and takes it home; false when there is none left or not the money for it */
export function buy(p: ProgressSave, id: WareId): boolean {
  const w = WARES[id], price = w.price(p);
  if (price === null || p.coins < price) return false;
  p.coins -= price;
  w.take(p);
  return true;
}
