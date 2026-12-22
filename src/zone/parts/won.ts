import { bag, strings, type Part } from '../saves';

/** What he has beaten and taken in his own city, by name: camps cleared at least once, heads, rares, finds. The camp
 *  fills again for everybody; what it did to the street and to the boss stays done for him. */
export interface Won { camps: string[]; heads: string[]; rares: string[]; finds: string[] }
const part: Part<Won> = {
  id: 'won', of: 'mine',
  fresh: () => ({ camps: [], heads: [], rares: [], finds: [] }),
  read: (raw) => { const o = bag(raw); return { camps: strings(o.camps), heads: strings(o.heads), rares: strings(o.rares), finds: strings(o.finds) }; },
};
export default part;
