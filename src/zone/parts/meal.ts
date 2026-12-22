import { bag, num, type Part } from '../saves';

/** what he ate last, and until when it helps, in seconds played */
export interface Meal { dish: string | null; until: number }
const part: Part<Meal> = {
  id: 'meal', of: 'hero', fresh: () => ({ dish: null, until: 0 }),
  read: (raw) => { const o = bag(raw); return { dish: typeof o.dish === 'string' ? o.dish : null, until: num(o.until, 0, 1e10, 0) }; },
};
export default part;
