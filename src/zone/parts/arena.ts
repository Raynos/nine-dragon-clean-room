import { bag, num, times, type Part } from '../saves';

/** the most waves he stood in each arena, the city's day he last had its prize, and a purse not yet paid out */
export interface Arenas { best: Record<string, number>; paid: Record<string, number>; purse: { xp: number; coins: number } | null }
const part: Part<Arenas> = {
  id: 'arena', of: 'hero', fresh: () => ({ best: {}, paid: {}, purse: null }),
  read: (raw) => {
    const o = bag(raw), p = bag(o.purse), xp = Math.floor(num(p.xp, 0, 1e9, 0)), coins = Math.floor(num(p.coins, 0, 1e9, 0));
    return { best: times(o.best), paid: times(o.paid), purse: xp || coins ? { xp, coins } : null };
  },
};
export default part;
