import { bag, num, type Part } from '../saves';

/** what the guards have against him and have not settled: which deed, how bad, since when, and until when they know his face (the city's own time) */
export interface Wanted { deed: string; trouble: number; at: number; until: number; /** the home it was done to */ of?: string }
export interface GuardsSave { wanted: Wanted | null; /** times he got away, was caught, and beat them */ away: number; caught: number; beat: number }
const T = 1e12, whole = (x: unknown): number => Math.floor(num(x, 0, T, 0));
const part: Part<GuardsSave> = {
  id: 'guards', of: 'mine', fresh: () => ({ wanted: null, away: 0, caught: 0, beat: 0 }),
  read: (raw) => {
    const o = bag(raw), w = bag(o.wanted), at = num(w.at, 0, T, 0), until = num(w.until, 0, T, 0), known = typeof w.deed === 'string' && w.deed.length > 0 && until > at;
    return { wanted: known ? { deed: w.deed as string, trouble: Math.max(1, Math.min(3, whole(w.trouble))), at, until, ...(typeof w.of === 'string' && { of: w.of }) } : null, away: whole(o.away), caught: whole(o.caught), beat: whole(o.beat) };
  },
};
export default part;
