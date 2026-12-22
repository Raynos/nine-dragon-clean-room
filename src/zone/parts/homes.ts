import { bag, strings, type Part } from '../saves';

/** the flats he has bought, and where each thing he found has been put: [flat, place in it] */
export interface Homes { own: string[]; put: Record<string, readonly [string, string]> }
const part: Part<Homes> = {
  id: 'homes', of: 'mine', fresh: () => ({ own: [], put: {} }),
  read: (raw) => {
    const o = bag(raw);
    return { own: strings(o.own), put: Object.fromEntries(Object.entries(bag(o.put)).flatMap(([id, x]) => (Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string' ? [[id, [x[0], x[1]] as const]] : []))) };
  },
};
export default part;
