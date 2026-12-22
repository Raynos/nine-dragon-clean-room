import { bag, num, type Part } from '../saves';

/** One night at the tables. It is kept, so that closing the page takes back no bet and deals no other cards. */
export interface Night {
  /** the city's day it belongs to */
  day: number;
  /** coins he came with */
  came: number;
  /** won, or lost below nought */
  net: number;
  /** rounds dealt, ever: the dice hang on it */
  dealt: number;
  dice: number;
  /** the day on which he last looked at a die before he bet */
  looked?: number;
  /** a hand of cards that is not over: what he has in it */
  hand: { stake: number; raised: boolean } | null;
}
const part: Part<Night> = {
  id: 'night', of: 'hero',
  fresh: () => ({ day: -1, came: 0, net: 0, dealt: 0, dice: Math.floor(Math.random() * 2 ** 31), looked: -1, hand: null }),
  read(raw) {
    const o = bag(raw), h = bag(o.hand), whole = (x: unknown, lo = 0): number => Math.floor(num(x, lo, 1e12, 0)), stake = whole(h.stake);
    return { day: Math.floor(num(o.day, -1, 1e9, -1)), came: whole(o.came), net: whole(o.net, -1e12), dealt: whole(o.dealt), dice: whole(o.dice), looked: Math.floor(num(o.looked, -1, 1e9, -1)), hand: stake > 0 ? { stake, raised: h.raised === true } : null };
  },
};
export default part;
