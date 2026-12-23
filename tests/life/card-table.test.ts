import { describe, expect, it } from 'vitest';
import { called } from '../../src/life/card-look';
import { CardTable, strength, type Hand } from '../../src/life/cards';
import { GAMES, House } from '../../src/life/house';
import { Clock } from '../../src/zone/clock';
import { Earner } from '../../src/zone/earn';
import nightPart from '../../src/zone/parts/night';
import personPart from '../../src/zone/parts/person';

const says = (h: Hand): string => called(h, strength(h)), MAN = { bluffs: 0.5, shows: 0.8, alsoTrue: 0.1 };
const table = (dice: number): { house: House; cards: CardTable; e: Earner; clock: Clock } => {
  const e = new Earner(personPart.fresh()); e.take({ xp: 0, coins: 400 }); const clock = new Clock({ t: 0, seed: 1 } as never), house = new House({ ...nightPart.fresh(), dice }, e, clock); return { house, cards: new CardTable(house, MAN), e, clock };
};

describe('a table where they play three cards each', () => {
  it('calls every hand by its name', () => {
    // (a card is its face, 0 for a two to 12 for an ace, and 13 for each suit)
    expect(says([7, 20, 33])).toBe('three nines'); expect(says([3, 4, 5])).toBe('a run in one suit'); expect(says([0, 5, 9])).toBe('one suit'); expect(says([3, 17, 31])).toBe('a run');
    expect(says([12, 13, 27])).toBe('a run'); expect(says([7, 20, 3])).toBe('a pair of nines'); expect(says([1, 14, 12])).toBe('a pair of threes'); expect(says([12, 20, 29])).toBe('ace high'); expect(says([0, 14, 29])).toBe('five high');
  });
  it('never costs more than two stakes, and leaves the other games alone while a hand is open', () => {
    for (let n = 0; n < 200; n++) {
      const { house, cards, e } = table(n), stake = Math.min(20, house.most(2, 2)); expect(cards.sit(stake)).toBeNull(); expect(house.bet(GAMES.get('dice')!, 'big', 5)).toBe('a hand is open');
      const before = e.person.coins, net = cards.end(n % 3 ? 'stay' : 'fold'); expect(net).toBeGreaterThanOrEqual(-2 * stake); expect(e.person.coins).toBe(before + net); expect(cards.dealt).toBeNull();
    }
  });
  it('is worth watching: his hand at his ear means a bluff far more often than not', () => {
    let ear = 0, lies = 0; for (let n = 0; n < 1500; n++) { const { cards } = table(n); cards.sit(5); const d = cards.dealt!; if (!d.habit) continue; ear++; if (strength(d.theirs) < 1e6) lies++; }
    expect(ear).toBeGreaterThan(200); expect(lies / ear).toBeGreaterThan(0.85);
  });
});
