// Until the smith fits a working bow, keep its items, claims and bag space.
// Give the pause menu, shop and Bag the same view of what can be used.
import { perkOf, ROOM, slotOf, SLOTS, type Gear, type Item } from '../game/items';

export const usable = (i: Item, ownsBow = false): boolean => ownsBow || slotOf(i) !== 'bow';
const bladeOnly = SLOTS.filter(s => s !== 'bow');

export function inventory(gear: Gear, ownsBow = false) {
  const shown = (i: Item) => usable(i, ownsBow), bag = gear.bag.filter(shown);
  return { slots: ownsBow ? SLOTS : bladeOnly, bag, room: ROOM - (gear.bag.length - bag.length), waiting: gear.claimBox.filter(shown) };
}

/** The city's held shot and capped current differ from the repeating bow. */
export function cityPerk(i: Item): string {
  if (i.base === 'crossbow-string') return 'Keep up to 55% charge through a dodge. Draw again within 2 seconds. Full draw takes 0.84 s instead of 0.6 s.';
  if (i.base === 'arc-bolt-mod') return 'Current reaches 6 m instead of 4.5 m. At most two more foes.';
  return perkOf(i);
}
