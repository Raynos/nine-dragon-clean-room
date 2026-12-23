import { bag, type Part } from '../saves';

/** the districts he has set foot in that have a head of their own: from then on that one stands on his maps (src/zone/open/wardens.ts) */
export interface WardensSave { seen: string[] }
const part: Part<WardensSave> = { id: 'wardens', of: 'mine', fresh: () => ({ seen: [] }), read: (raw) => { const { seen } = bag(raw); return { seen: Array.isArray(seen) ? [...new Set(seen.filter((x): x is string => typeof x === 'string'))] : [] }; } };
export default part;
