import { levelAt, MAX_LEVEL, toNext } from '../pay';
import { bag, num, times, type Part } from '../saves';

/** who he is by now */
export interface Person {
  level: number;
  /** since that level began */
  xp: number;
  /** earned at level 20: it buys marks one day */
  extra: number;
  coins: number;
  /** for each mission that is on: what its foes have paid so far */
  purse: { xp: Record<string, number>; coins: Record<string, number> };
  /** Experience he never earned: he opened a later mission without the ones before it, and is lent the levels up to it. `level`: that mission's.
   *  Null: a save from before this was written down (22 December) */
  lent?: { xp: number; level: number } | null;
  /** The level he has been told of. One that comes with the end of a mission is told him where he stands next, and not over a loading picture */
  told: number;
  /** seconds played */
  played: number;
}
const MOST = Number.MAX_SAFE_INTEGER;
/** what a new hero has in his pocket: a meal, and one plain thing from the smith; nothing from the tailor */
export const PURSE = 25;
const part: Part<Person> = {
  id: 'person', of: 'hero',
  fresh: () => ({ level: 1, xp: 0, extra: 0, coins: PURSE, purse: { xp: {}, coins: {} }, lent: { xp: 0, level: 1 }, told: 1, played: 0 }),
  read(raw) {
    const o = bag(raw), purse = bag(o.purse), level = Math.floor(num(o.level, 1, MAX_LEVEL, 1)), whole = (x: unknown) => Math.floor(num(x, 0, MOST, 0));
    return { level, xp: level === MAX_LEVEL ? 0 : Math.min(whole(o.xp), toNext(level) - 1), extra: whole(o.extra), coins: whole(o.coins), purse: { xp: times(purse.xp), coins: times(purse.coins) }, lent: o.lent && typeof o.lent === 'object' ? { xp: Math.min(whole(bag(o.lent).xp), /* (levels have become cheaper since) */ levelAt(Math.floor(num(bag(o.lent).level, 1, MAX_LEVEL, 1)))), level: Math.floor(num(bag(o.lent).level, 1, MAX_LEVEL, 1)) } : null, told: Math.min(level, Math.floor(num(o.told, 1, MAX_LEVEL, level))), played: num(o.played, 0, 1e10, 0) };
  },
};
export default part;
