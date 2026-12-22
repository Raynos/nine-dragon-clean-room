import { bag, times, type Part } from '../saves';

/** his best time in each race (s), when he came to each gate in it, and the city's day he last had its prize (for a race with medals, also `id.gold` and so on) */
export interface Races { best: Record<string, number>; paid: Record<string, number>; splits: Record<string, number[]> }
const rows = (raw: unknown): Record<string, number[]> => Object.fromEntries(Object.entries(bag(raw)).filter((e): e is [string, number[]] => Array.isArray(e[1]) && e[1].length < 100 && e[1].every((t) => typeof t === 'number' && Number.isFinite(t))));
const part: Part<Races> = {
  id: 'races', of: 'hero', fresh: () => ({ best: {}, paid: {}, splits: {} }),
  read: (raw) => { const o = bag(raw); return { best: times(o.best), paid: times(o.paid), splits: rows(o.splits) }; },
};
export default part;
