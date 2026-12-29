import { expect, it } from 'vitest';
import { stakesAt } from '../../src/life/dice-table';
import { GAMES, House, LEAST } from '../../src/life/house';
import { DAY } from '../../src/zone/clock';
import nightPart from '../../src/zone/parts/night';
import { SaveShelf } from './saves/shelf';

const beads = GAMES.get('beads')!, dice = GAMES.get('dice')!;
const sit = (coins: number) => {
  const shelf = new SaveShelf(), visit = shelf.visit();
  visit.earner.person.coins = coins;
  const house = new House(visit.file.hero.get(nightPart), visit.earner, visit.city.clock);
  return { shelf, visit, house };
};

it.each([[1, 1], [18, 2], [25, 3], [32, 4], [221, 30]])('opens with %i coins at a legal bead stake for every guess, up to four', (coins, most) => {
  for (const pick of beads.picks) {
    const { house } = sit(coins);
    const first = stakesAt(house, beads);
    expect(first).toMatchObject({ no: null, most, stake: Math.min(4, most) });
    expect(first.all[0]).toBe(LEAST);
    expect(first.all.at(-1)).toBe(most);
    expect(first.all.every((n, i) => (!i || n > first.all[i - 1]!) && n <= house.most(beads.best(pick)))).toBe(true);
    expect(typeof house.bet(beads, pick, first.stake)).toBe('object');
    expect(house.night.dealt).toBe(1);
  }
});

it('keeps the minimum, intermediate and maximum reachable and resets a large choice on a new visit', () => {
  const { house } = sit(221);
  expect(stakesAt(house, beads, 1).stake).toBe(1);
  expect(stakesAt(house, beads, 3).stake).toBe(3);
  const high = stakesAt(house, beads, 100);
  expect(high.stake).toBe(30);
  expect(high.all).toContain(10);
  expect(stakesAt(house, beads).stake).toBe(4);
  expect(stakesAt(house, dice).stake).toBe(10);
  expect(stakesAt(house, dice, 4).stake).toBe(2);
});

it('rechecks the saved payout room after each result and restores the allowance only the next city day', () => {
  const { shelf, house, visit } = sit(32);
  const bet = house.bet(beads, '1', stakesAt(house, beads).stake);
  if (typeof bet === 'string') throw new Error(bet);
  const next = stakesAt(house, beads, 4);
  if (bet.net > 0) expect(next).toEqual({ no: 'won enough', all: [], most: 0, stake: 0 });
  else expect(next).toEqual({ no: null, all: [1, 2], most: 2, stake: 2 });
  expect(visit.keep()).toBe('kept');
  const back = shelf.visit(), again = new House(back.file.hero.get(nightPart), back.earner, back.city.clock);
  expect(stakesAt(again, beads)).toEqual(next);
  expect(again.night).toEqual(house.night);
  back.city.clock.tick(DAY);
  expect(stakesAt(again, beads)).toMatchObject({ no: null, stake: bet.net > 0 ? 4 : 3 });
  expect(again.night).toMatchObject({ net: 0, dealt: 1 });
});

it('explains an empty purse, an open hand and each nightly limit without spending another coin', () => {
  expect(stakesAt(sit(0).house, beads)).toEqual({ no: 'short', all: [], most: 0, stake: 0 });
  const { house } = sit(32);
  expect(house.open(1)).toBeNull();
  expect(stakesAt(house, beads).no).toBe('a hand is open');
  house.close(0);
  house.night.net = -6;
  expect(stakesAt(house, beads).no).toBe('lost enough');
  house.night.net = 10;
  expect(stakesAt(house, beads).no).toBe('won enough');
  expect(stakesAt(house, dice).stake).toBe(2);
  expect(house.night.dealt).toBe(1);
});

it('settles every possible guess on the same saved deal, with one winning payout and three losses', () => {
  const { shelf, visit } = sit(32);
  expect(visit.keep()).toBe('kept');
  const results = beads.picks.map(pick => {
    const v = shelf.visit(), house = new House(v.file.hero.get(nightPart), v.earner, v.city.clock);
    const r = house.bet(beads, pick, stakesAt(house, beads).stake);
    if (typeof r === 'string') throw new Error(r);
    expect(v.earner.person.coins).toBe(32 + r.net);
    expect(house.night.dealt).toBe(1);
    expect(stakesAt(house, beads).most).toBe(r.net > 0 ? 0 : 2);
    return r.net;
  });
  expect(results.sort((a, b) => a - b)).toEqual([-4, -4, -4, 11]);
});
