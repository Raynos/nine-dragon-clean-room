// Keep the house rules independent of the buttons. The old window used the first
// column's limit even at beads, where every guess can pay more than even money.
import { expect, it } from 'vitest';
import { GAMES, House } from '../../src/life/house';
import nightPart from '../../src/zone/parts/night';
import { SaveShelf } from './saves/shelf';

it.each([[25, 5, 3], [32, 6, 4]])('with %i coins the generic ceiling can leave every bead guess illegal', (coins, generic, limit) => {
  const shelf = new SaveShelf(), v = shelf.visit(), beads = GAMES.get('beads')!;
  v.earner.person.coins = coins;
  const night = v.file.hero.get(nightPart), house = new House(night, v.earner, v.city.clock);
  expect(house.most()).toBe(generic);
  for (const pick of beads.picks) {
    expect(house.most(beads.best(pick))).toBe(limit);
    expect(house.bet(beads, pick, 5)).toBe('too much');
  }
  expect([night.dealt, v.earner.person.coins]).toEqual([0, coins]);
  const bet = house.bet(beads, '1', limit);
  if (typeof bet === 'string') throw new Error(bet);
  const net = (bet.thrown as { left: number }).left === 1 ? Math.floor(limit * 2.85) : -limit;
  expect([night.net, night.dealt, v.earner.person.coins]).toEqual([net, 1, coins + net]);
  expect(v.keep()).toBe('kept');
  const again = shelf.visit();
  expect(again.file.hero.get(nightPart)).toEqual(night);
  expect(again.earner.person.coins).toBe(coins + net);
});
