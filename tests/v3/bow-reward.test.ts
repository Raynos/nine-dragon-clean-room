import { expect, it } from 'vitest';
import { canDiscard, newGear, readGear, reward, ROOM, stow, type Gear, type Item } from '../../src/game/items';
import { Haul } from '../../src/zone/haul';
import { ring } from '../combat/ring';
import { SaveShelf } from './saves/shelf';

const string = 'crossbow-string';
function strings(gear: Gear): Item[] {
  return [...Object.values(gear.worn), ...gear.bag, ...gear.claimBox].filter(i => i.base === string);
}

it('pays the original item from The Wall once, even when the player leaves before picking it up', async () => {
  const shelf = new SaveShelf(), visit = shelf.visit(), quest = visit.quests.book.get('the-wall')!;
  expect(quest.pays).toBe(string);
  const haul = new Haul(visit, visit.quests.book.get('m1')!);
  haul.joins((await ring()).fight);
  expect(haul.reward(quest.pays!)).toBe(true);
  expect(haul.reward(quest.pays!)).toBe(false);
  const item = haul.fallen[0].item;
  expect(item).toMatchObject({ base: string, level: 7, grade: 2 });
  haul.leaves();
  expect(visit.gear.worn.bow).toBe(item);
  expect(visit.keep()).toBe('kept');
  for (let n = 0; n < 2; n++) {
    const again = shelf.visit();
    expect(strings(again.gear)).toEqual([item]);
    expect(reward(again.gear, string)).toBeNull();
    expect(again.keep()).toBe('kept');
  }
});

it('recovers an old award record with a full bag without selling, scrapping or duplicating the string', () => {
  const old = newGear();
  for (let i = 0; i < ROOM; ++i) stow(old, { id: old.next++, base: 'post-coat', grade: 1, level: 4 });
  old.rewards = [string];
  const recovered = readGear(old);
  const [piece] = strings(recovered);
  expect(recovered.claimBox).toEqual([piece]);
  expect(canDiscard(piece)).toBe(false);
  expect(recovered.bag).toEqual(old.bag);
  expect(recovered.parts).toBe(0);
  expect(strings(readGear(readGear(recovered)))).toEqual([piece]);
});
