import { bag, strings, type Part } from '../saves';

/** the travel stops he has walked up to, by name: his own, whoever's city he is in */
export interface StopsSave { found: string[] }
const part: Part<StopsSave> = { id: 'stops', of: 'hero', fresh: () => ({ found: [] }), read: (raw) => ({ found: strings(bag(raw).found) }) };
export default part;
