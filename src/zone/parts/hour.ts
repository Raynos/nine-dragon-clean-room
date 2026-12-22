import { bag, num, type Part } from '../saves';

/** a mission may hold the hour for its own hero, such as nine in the evening. The city's clock goes on behind it */
export interface Hour { held: number | null }
const part: Part<Hour> = {
  id: 'hour', of: 'mine', fresh: () => ({ held: null }),
  read: (raw) => { const h = bag(raw).held; return { held: typeof h === 'number' ? num(h, 0, 24, 0) % 24 : null }; },
};
export default part;
