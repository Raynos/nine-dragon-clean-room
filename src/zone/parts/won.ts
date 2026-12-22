import { bag, strings, type Part } from '../saves';

/** What he has beaten and taken in his own city, by name: camps cleared at least once, heads, rares, finds. The camp
 *  fills again for everybody; what it did to the street and to the boss stays done for him. */
export interface Won { camps: string[]; heads: string[]; rares: string[]; finds: string[];
  /** of foes a quest sent, those down already, by their places. A fight broken off goes on with the rest */
  fallen: Record<string, number[]> }
const fallen = (raw: unknown): Record<string, number[]> => Object.fromEntries(Object.entries(bag(raw)).map(([id, x]) => [id, Array.isArray(x) ? [...new Set(x.filter((n): n is number => Number.isInteger(n) && n >= 0))] : []]));
const part: Part<Won> = {
  id: 'won', of: 'mine',
  fresh: () => ({ camps: [], heads: [], rares: [], finds: [], fallen: {} }),
  read: (raw) => { const o = bag(raw); return { camps: strings(o.camps), heads: strings(o.heads), rares: strings(o.rares), finds: strings(o.finds), fallen: fallen(o.fallen) }; },
};
export default part;
