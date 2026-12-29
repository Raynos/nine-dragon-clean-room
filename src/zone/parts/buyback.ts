// The counter's receipts travel with the hero. One write keeps his purse, bag
// and the things held for him together, even if the next write is interrupted.
import { canDiscard, PART, price, readGear, ROOM, type Item } from '../../game/items';
import { bag, type Part } from '../saves';

export type Lot = { item: Item; position: number } | { parts: number };
export type Receipt = Lot & { id: number; day: number; coins: number };
interface Ledger { next: number; sold: Receipt[] }
const whole = (n: unknown, min = 1): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= min;

const part: Part<Ledger> = {
  id: 'buyback', of: 'hero',
  fresh: () => ({ next: 1, sold: [] }),
  read(raw) {
    const o = bag(raw), seen = new Set<number>(), gear = new Set<number>(), sold: Receipt[] = [];
    let next = whole(o.next) ? o.next : 1;
    if (Array.isArray(o.sold)) for (const value of o.sold) {
      const { id, day, coins, item: rawItem, parts, position } = bag(value);
      if (!whole(id) || seen.has(id) || !whole(day, 0) || !whole(coins)) continue;
      if (rawItem === undefined) {
        if (!whole(parts) || coins !== parts * PART) continue;
        sold.push({ id, day, coins, parts });
      } else {
        // Use the bag's rules for bases, grades and upgrades. Never let a
        // repaired or repeated id, quest reward or forged discount through.
        const item = readGear({ bag: [rawItem] }).bag[0];
        if (!item || item.id !== bag(rawItem).id || gear.has(item.id) || !canDiscard(item) || coins !== price(item)) continue;
        if (!whole(position, 0) || position >= ROOM || parts !== undefined) continue;
        gear.add(item.id);
        sold.push({ id, day, coins, item, position });
      }
      seen.add(id);
      next = Math.max(next, id + 1);
    }
    return { next, sold };
  },
};
export default part;
