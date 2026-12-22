import { bag, strings, type Part } from '../saves';

/** What he has bought that there was only one of. A piece's name has the day in it, so what is older than yesterday is let go when he buys (shops/smith.ts) */
export interface Shops { sold: string[] }
const part: Part<Shops> = { id: 'shops', of: 'hero', fresh: () => ({ sold: [] }), read: (raw) => ({ sold: strings(bag(raw).sold).slice(-200) }) };
export default part;
