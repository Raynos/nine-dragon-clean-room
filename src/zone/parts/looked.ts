import { bag, strings, type Part } from '../saves';

/** what he has looked at for a full second, by name */
export interface LookedSave { at: string[] }
const part: Part<LookedSave> = { id: 'looked', of: 'mine', fresh: () => ({ at: [] }), read: (raw) => ({ at: strings(bag(raw).at) }) };
export default part;
