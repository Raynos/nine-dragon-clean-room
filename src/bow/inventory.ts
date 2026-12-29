// Inactive equipment stays in the save, including its claim and its bag space.
// Give the pause menu, shop and Bag the same view of what can be used.
import { ROOM, slotOf, SLOTS, type Gear, type Item } from '../game/items';

export const usable = (i: Item): boolean => slotOf(i) !== 'bow';
const slots = SLOTS.filter(s => s !== 'bow');

export function inventory(gear: Gear) {
  const bag = gear.bag.filter(usable);
  return { slots, bag, room: ROOM - (gear.bag.length - bag.length), waiting: gear.claimBox.filter(usable) };
}
