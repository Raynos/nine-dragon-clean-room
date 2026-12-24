import { bag, type Part } from '../saves';

/** what Pui's fire watch remembers of him: he took the end of their hose, or he hit them while they put a fire out */
export interface WatchSave { how: 'hose' | 'hit' | null }
const part: Part<WatchSave> = { id: 'watch', of: 'mine', fresh: () => ({ how: null }), read: (raw) => { const { how } = bag(raw); return { how: how === 'hose' || how === 'hit' ? how : null }; } };
export default part;
