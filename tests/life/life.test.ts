import { describe, expect, it } from 'vitest';
import guesses from '../../story/guesses.json';
import { Rng } from '../../src/core/rng';
import { CardTable, deal, RAKE, strength, type Hand, type Rival } from '../../src/life/cards';
import { GAMES, House, NIGHT } from '../../src/life/house';
import { bowl, DISHES, eat, helped, MOST, priceOf } from '../../src/life/meal';
import { Race, raceFaults, type RaceData } from '../../src/life/race';
import { Clock, DAY } from '../../src/zone/clock';
import { Earner } from '../../src/zone/earn';
import { foePay } from '../../src/zone/pay';
import mealPart from '../../src/zone/parts/meal';
import nightPart, { type Night } from '../../src/zone/parts/night';
import personPart from '../../src/zone/parts/person';
import racesPart from '../../src/zone/parts/races';
import { City, Visit } from '../../src/zone/visit';
import { roll } from '../../src/game/items';

const RIVAL: Rival = { bluffs: 0.5, shows: 0.8, alsoTrue: 0.1 };
const table = (coins: number, dice = 1) => {
  const e = new Earner(personPart.fresh()), clock = new Clock({ t: 0, seed: 1 }), night: Night = { ...nightPart.fresh(), dice };
  e.person.coins = coins;
  return { e, clock, night, house: new House(night, e, clock) };
};
/** plays as recklessly as the house lets him until it sends him home */
function reckless(house: House, rng: Rng): void {
  const cards = new CardTable(house, RIVAL);
  for (let n = 0; n < 400 && !house.no(); n++) {
    if (rng.chance(0.3)) { if (!cards.sit(Math.max(5, house.most(2, 2)))) cards.end('stay'); else if (house.most() < 10) return; continue; }
    const g = rng.pick([...GAMES.values()]), pick = rng.pick(g.picks);
    house.bet(g, pick, Math.max(5, house.most(g.best(pick))));
  }
}

describe('a bad night', () => {
  it('costs a fifth of his coins at most, over ten thousand nights of the worst play', () => {
    let worst = 0, sent = 0;
    for (let s = 1; s <= 10000; s++) {
      const rng = new Rng(s), came = s % 20 ? rng.int(0, 20000) : rng.int(0, 60), most = Math.max(2, Math.floor(came * NIGHT)), { e, house } = table(came, s);
      reckless(house, rng);
      expect(e.person.coins).toBeGreaterThanOrEqual(Math.max(0, came - most)); // (with a very small purse: two coins)
      expect(e.person.coins - came, 'the house has only so much').toBeLessThanOrEqual(2 * most);
      expect(Number.isInteger(e.person.coins)).toBe(true);
      worst = Math.max(worst, came >= 10 ? 1 - e.person.coins / came : 0);
      if (house.no() === 'lost enough') sent++;
    }
    console.info(`the worst night in 10,000 cost ${(worst * 100).toFixed(1)}% of the purse; ${sent} ended with the house sending him home`);
    expect(worst).toBeGreaterThan(0.15);
    expect(sent).toBeGreaterThan(1000);
  });
  it('touches no gear, no story, no level and no street', () => {
    const v = new Visit(new City(null), null), rng = new Rng(4);
    v.earner.person.coins = 5000; v.earner.person.level = 9;
    for (let n = 0; n < 8; n++) v.gear.bag.push(roll(rng, v.gear, 9));
    v.quests.save.carry.push('letter');
    const his = () => JSON.stringify([v.gear, v.quests.save, v.won, v.spot, v.earner.person.level, v.earner.person.xp, v.streets.places().map((p) => v.streets.at(p))]);
    const before = his(), night = { ...nightPart.fresh(), dice: 11 };
    for (let d = 0; d < 30; d++) { reckless(new House(night, v.earner, v.city.clock), rng); v.city.tick(DAY); }
    expect(v.earner.person.coins).not.toBe(5000);
    expect(his()).toBe(before);
  });
  it('the check sees a house that has no limit', () => {
    const { e, night, house } = table(1000, 5), rng = new Rng(5);
    for (let n = 0; n < 300; n++) { night.came = 1e9; night.net = 0; const s = Math.min(100, e.person.coins); if (s >= 5) house.bet(GAMES.get('beads')!, rng.pick(['1', '2']), s); }
    expect(e.person.coins).toBeLessThan(800);
  });
  it('ends, and tomorrow he may come again', () => {
    const { e, clock, house } = Array.from({ length: 20 }, (_, n) => {
      const t = table(1000, n + 1);
      while (!t.house.no()) t.house.bet(GAMES.get('dice')!, 'big', Math.min(t.house.most(), 40));
      return t;
    }).find((t) => t.house.no() === 'lost enough')!;
    expect(house.no()).toBe('lost enough');
    expect(e.person.coins).toBeGreaterThanOrEqual(800);
    clock.tick(DAY);
    expect(house.no()).toBe(null);
  });
  it('a poor man is turned away at the door', () => { expect(table(0).house.no()).toBe('short'); expect(table(1).house.no()).toBe(null); expect(table(1).house.no(2, 2)).toBe('short'); expect(table(2).house.no(2, 2)).toBe(null); });
  it('whoever may sit down can also bet: no purse and no moment of a night leaves him before dead buttons', () => {
    for (let coins = 1; coins < 130; coins++) for (const [times, best] of [[1, 1], [2, 2]] as const) for (let net = -coins; net <= coins; net++) {
      const { e, night, house } = table(coins); house.no(); night.net = net; e.person.coins = coins + net; const no = house.no(times, best), most = house.most(best, times);
      if ((no === null) !== most >= 1) expect({ coins, net, times, no, most }).toEqual('one of the two');
    }
    // (a hero who has just begun)
    expect(table(25).house.most(2, 2)).toBeGreaterThanOrEqual(2); expect(table(25).house.most()).toBe(5);
  });
});

describe('the games', () => {
  const odds = (id: string, pick: string): number => {
    const g = GAMES.get(id)!, rng = new Rng(9), N = 200000;
    let sum = 0;
    for (let n = 0; n < N; n++) sum += g.pays(pick, g.throw(rng));
    return sum / N;
  };
  it('the dice and the beads keep a little for the house, and no more', () => {
    for (const p of ['small', 'big']) { expect(odds('dice', p)).toBeGreaterThan(-0.04); expect(odds('dice', p)).toBeLessThan(-0.015); }
    for (const p of ['1', '2', '3', '4']) { expect(odds('beads', p)).toBeGreaterThan(-0.06); expect(odds('beads', p)).toBeLessThan(-0.015); }
    expect(odds('dice', 'three-alike')).toBeLessThan(0);
  });
  it('ranks three cards as the table does', () => {
    const c = (s: string): Hand => s.split(' ').map((x) => '23456789TJQKA'.indexOf(x[0]) + 13 * 'shdc'.indexOf(x[1])) as unknown as Hand;
    const order = ['5s 3h 2d', 'As Kh Jd', '2s 2h 3d', 'As Ah Kd', 'As 2h 3d', 'Qs Kh Ad', '2s 3s 5s', 'As Ks Js', '2s 3s 4s', 'Qs Ks As', '2s 2h 2d', 'As Ah Ad'];
    const n = order.map((x) => strength(c(x)));
    expect([...n].sort((a, b) => a - b)).toEqual(n);
    expect(new Set(n).size).toBe(n.length);
  });
  it('at cards, watching the other one pays; staying in blindly does not', () => {
    const play = (stay: (d: ReturnType<typeof deal>) => boolean): number => {
      let sum = 0;
      const N = 40000;
      for (let s = 0; s < N; s++) { const d = deal(new Rng(s * 7 + 1), RIVAL), won = strength(d.mine) > strength(d.theirs); sum += !d.raise ? (won ? 1 - RAKE : -1) : !stay(d) ? -1 : won ? 2 - 2 * RAKE : -2; }
      return sum / N;
    };
    const blind = play(() => true), timid = play(() => false), watching = play((d) => d.habit || strength(d.mine) >= 1e6), hisCards = play((d) => strength(d.mine) >= 1e6);
    console.info(`cards, coins a hand for each staked: blind ${blind.toFixed(3)}, always folding ${timid.toFixed(3)}, by his cards ${hisCards.toFixed(3)}, by the habit too ${watching.toFixed(3)}`);
    expect(blind).toBeLessThan(0); expect(timid).toBeLessThan(0);
    expect(watching).toBeGreaterThan(0); expect(watching).toBeGreaterThan(hisCards);
  });
  it('a page that is closed takes back no bet and deals no other cards', () => {
    const { e, night, clock, house } = table(1000, 3), t = new CardTable(house, RIVAL);
    expect(t.sit(20)).toBe(null);
    const dealt = t.dealt, again = nightPart.read(JSON.parse(JSON.stringify(night))), h2 = new House(again, e, clock), t2 = new CardTable(h2, RIVAL);
    expect(t2.dealt).toEqual(dealt);
    expect(h2.no()).toBe('a hand is open');
    expect(h2.bet(GAMES.get('dice')!, 'big', 5)).toBe('a hand is open');
    const lost = t2.end('fold');
    expect(lost).toBe(-20); expect(e.person.coins).toBe(980);
    const one = new House(nightPart.read(JSON.parse(JSON.stringify(again))), new Earner({ ...e.person }), clock), two = new House(again, e, clock);
    expect(one.bet(GAMES.get('dice')!, 'big', 5)).toEqual(two.bet(GAMES.get('dice')!, 'big', 5));
  });
  it('takes no stake that is not a whole number of coins he may lose', () => {
    const { house } = table(1000), dice = GAMES.get('dice')!;
    for (const s of [0, -5, 5.5, NaN, Infinity, 201]) expect(house.bet(dice, 'big', s), String(s)).toBe('too much');
    expect(house.bet(dice, 'sideways', 10)).toBe('too much');
  });
});

describe('food', () => {
  it('helps for a while, costs little, and never decides a fight', () => {
    const e = new Earner(personPart.fresh()), meal = mealPart.fresh();
    expect(Object.keys(guesses.food.dishes).sort(), 'every dish has a price').toEqual(Object.keys(DISHES).sort());
    for (const [id, d] of Object.entries(DISHES)) {
      for (const [k, v] of Object.entries(d.gives)) expect(v, `${id} ${k}`).toBeLessThanOrEqual(MOST[k as keyof typeof MOST]);
      for (let l = 1; l <= 20; l++) expect(priceOf(id, l), `${id} at ${l}: no more than three foes carry`).toBeLessThanOrEqual(3 * foePay('common', l, l).coins + 2);
    }
    e.person.coins = 0; expect(eat('beef-noodles', meal, e), 'no coins').toBe(false);
    e.person.coins = 100;
    expect(eat('beef-noodles', meal, e)).toBe(true);
    expect(e.person.coins).toBe(100 - bowl(1));
    expect(helped(meal, 14 * 60).health).toBe(0.12); expect(helped(meal, 16 * 60).health).toBe(0);
    eat('herbal-tea', meal, e);
    expect(helped(meal, 60)).toEqual({ health: 0, breath: 0.12, hits: 0, found: 0 });
    expect(helped(mealPart.read({ dish: 'gone', until: 99 }), 5)).toEqual({ health: 0, breath: 0, hits: 0, found: 0 });
  });
});

describe('races', () => {
  const RACE: RaceData = {
    id: 'test-roofs', name: 'Roofs', kind: 'roof', gates: [0, 40, 80, 120].map((x) => ({ at: { x, y: 0, z: 0 }, r: 3 })),
    legs: [{ gap: 6, slip: 4 }, { gap: 11, slip: 25 }, { gap: 0, slip: 0 }], rival: { who: 'the kite girl', at: [6, 12.5, 18] },
  };
  const run = (speed: number, saved = racesPart.fresh(), e = new Earner(personPart.fresh()), clock = new Clock({ t: 0, seed: 1 })) => {
    const r = new Race(RACE, saved, e, clock);
    for (let x = 0; !r.over; x += speed / 60) r.tick(1 / 60, { x, y: 0, z: 0 });
    return { r, saved, e, clock };
  };
  it('is won by being faster, pays once like a job and then a drink a day', () => {
    const { r, saved, e, clock } = run(9);
    expect(r.over!.won).toBe(true); expect(r.over!.best).toBe(true); expect(r.over!.coins).toBeGreaterThan(0); expect(r.lead).toBeGreaterThan(4);
    expect(run(8.5, saved, e, clock).r.over).toMatchObject({ won: true, best: false, coins: 0 });
    clock.tick(DAY);
    expect(run(8.5, saved, e, clock).r.over!.coins).toBe(6);
  });
  it('is lost without losing anything', () => {
    const e = new Earner(personPart.fresh()); e.person.coins = 50;
    const before = JSON.stringify(e.person);
    expect(run(5, racesPart.fresh(), e).r.over!.won).toBe(false);
    expect(run(0, racesPart.fresh(), e).r.over).toMatchObject({ won: false, best: false });
    expect(JSON.stringify(e.person)).toBe(before);
  });
  it('gates count in order, and the other one runs by the clock', () => {
    const r = new Race(RACE, racesPart.fresh(), new Earner(personPart.fresh()), new Clock({ t: 0, seed: 1 }));
    r.tick(1, { x: 120, y: 0, z: 0 });
    expect(r.next).toBe(1);
    expect(r.rival(3).x).toBeCloseTo(20); expect(r.rival(12.5).x).toBeCloseTo(80); expect(r.rival(99).x).toBe(120);
  });
  it('a course that would kill him, or that has nowhere to land, is refused', () => {
    expect(raceFaults(RACE)).toEqual([]);
    expect(raceFaults({ ...RACE, legs: [{ gap: 14, slip: 31 }, ...RACE.legs.slice(1)] }).join()).toMatch(/gap of 14 m.*falls 31 m/);
    expect(raceFaults({ ...RACE, rival: { who: 'x', at: [6, 5, 18] } }).join()).toMatch(/later than the last/);
    expect(raceFaults({ ...RACE, kind: 'glide', gates: [0, 150, 420, 500].map((x) => ({ at: { x, y: 0, z: 0 }, r: 5 })) })).toEqual(['test-roofs: 270 m from gate 2 to the next place to land, and 200 is the most']);
  });
});
