import { expect, it } from 'vitest';
import { newGear, readGear } from '../../src/game/items';
import { MAX_LEVEL } from '../../src/zone/pay';
import { goods } from '../../src/zone/shops/smith';

it('even at the level cap, every upgrade the dealer offers can survive saving and selling', () => {
  const gear = newGear();
  for (const [slot, base] of [['coat', 'post-coat'], ['boots', 'roof-boots'], ['module', 'wrist-spring']] as const) {
    gear.worn[slot] = { id: gear.next++, base, level: MAX_LEVEL, grade: 2 };
  }
  for (const id of ['smith', 'trader']) for (let day = 0; day < 12; day++) {
    const stock = goods(id, 7, day, MAX_LEVEL, gear);
    expect(stock.some(p => p.item.level === MAX_LEVEL)).toBe(true);
    expect(stock.every(p => p.item.level <= MAX_LEVEL)).toBe(true);
    const bag = stock.map(({ item }, i) => ({ ...item, id: gear.next + i }));
    expect(readGear({ ...gear, bag }).bag).toEqual(bag);
  }
});
