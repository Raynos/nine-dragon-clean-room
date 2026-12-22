import { times, type Part } from '../saves';

/** his best time in each race (s), and the city's day he last had its prize */
export interface Races { best: Record<string, number>; paid: Record<string, number> }
const part: Part<Races> = {
  id: 'races', of: 'hero', fresh: () => ({ best: {}, paid: {} }),
  read: (raw) => { const o = raw as Partial<Races> | null; return { best: times(o?.best), paid: times(o?.paid) }; },
};
export default part;
