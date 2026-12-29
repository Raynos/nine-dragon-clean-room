import { expect, test } from 'vitest';
import { stops } from '../../src/districts/meal-rail/site';
import type { Offer, Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { settle, take, turn, type Work } from '../../src/zone/neighbourhood/work';
import order, { balance, BALANCE, bowl, BOWL, TILE } from '../../src/zone/neighbourhood/meal-rail/orders';
import { balanceAt, catchAt, dorm, felt, kitchen, loadAt, NOTCHES, onLine, pinAngle } from '../../src/zone/neighbourhood/meal-rail/line';
import { workshop } from '../../src/zone/neighbourhood/meal-rail/workshop';
import { SaveShelf } from './saves/shelf';

function shift(shelf: SaveShelf) {
  const visit = shelf.visit(), life = streetLife(visit), hero = { pos: { ...stops.cook } };
  let offers: readonly Offer[] = [], coins = 0, sound = '';
  const o = {
    visit, calm: true, game: { hero, sound: (s: string) => sound = s },
    haul: { gives: (p: { coins: number }) => coins += p.coins },
    mmo: { note() {} }, soon() {},
    near: (p: typeof hero.pos, r: number) => Math.hypot(hero.pos.x - p.x, hero.pos.y - p.y, hero.pos.z - p.z) <= r,
    offers: (all: Offer[]) => offers = all,
  } as unknown as Zone;
  const see = workshop(o, life), now = () => visit.city.clock.now;
  return {
    get coins() { return coins; }, get sound() { return sound; }, get first() { return offers[0]; },
    visit, life, see, now,
    go(to: keyof typeof stops, dx = 0) { hero.pos = { ...stops[to], x: stops[to].x + dx }; see(); },
    do(w: Work, step: string, index = 0) {
      const ticket = turn(life, w, now())!;
      expect(ticket.step).toBe(step);
      expect(take(life, w, ticket, index, now())?.changed).toBe(true);
    },
  };
}

test.each(['felt', 'meal'])('an unclaimed order, interference, reload at the wheel, then %s on the beam', (choice) => {
  const shelf = new SaveShelf('red-door'), morning = shift(shelf);
  morning.visit.city.tick(2880);
  expect(morning.life.read(BOWL)).toBeUndefined();
  expect(turn(morning.life, balance, morning.now())).toBeNull();
  morning.do(bowl, 'order'); morning.do(bowl, 'brake'); morning.do(bowl, 'inspect');
  expect(loadAt(1273, morning.life.read(BOWL))).toBe(1);
  morning.go('bearing');
  const stale = morning.first;
  stale.press(); stale.press();
  expect(morning.life.read(BOWL)?.progress).toBe(1);
  morning.first.press(); morning.visit.keep();
  const evening = shift(shelf);
  evening.go('bearing');
  expect(evening.life.read(BOWL)?.progress).toBe(2);
  for (let i = 2; i < NOTCHES; i++) evening.first.press();
  expect(pinAngle(evening.life.read(BOWL)!.progress!)).toBe(0);
  expect(evening.first.word).toBe('Seat the pin');
  evening.first.press();
  expect(evening.sound).toBe('hit_metal');
  evening.do(bowl, 'listen'); evening.do(bowl, 'felt'); evening.do(bowl, 'choose', choice === 'meal' ? 1 : 0);
  expect(evening.life.read(BOWL)?.choice).toBe(choice);
  const payments: string[] = [];
  expect(settle(evening.life, bowl, (p) => payments.push(p))).toBe(true);
  evening.visit.keep();
  const night = shift(shelf);
  expect(settle(night.life, bowl, (p) => payments.push(p))).toBe(false);
  expect(payments).toEqual(['side']);
  expect(turn(night.life, bowl, night.now())).toBeNull();
  const end = night.life.read(BOWL)!;
  expect(onLine(loadAt(end.updated + 6, end), end.choice === 'felt')).toEqual(choice === 'felt' ? felt : dorm);
  expect(order.clues[0].read(night.life, 23)).toContain(choice === 'felt' ? 'towel' : 'stools');

  night.do(balance, 'weigh');
  night.go('treadle', -.5); night.first.press();
  expect(night.life.read(BALANCE)?.step).toBe('level');
  night.go('treadle', .44); night.first.press();
  night.go('vent'); night.first.press();
  expect(night.coins).toBe(0);
  expect(night.first.word).toBe('Watch the return');
  night.visit.city.tick(4);
  night.visit.keep();
  const again = shift(shelf);
  again.go('vent');
  expect(again.first.word).toBe('Watch the return');
  again.visit.city.tick(2.1); again.see();
  const unhook = again.first;
  expect(unhook.word).toBe('Unhook the load');
  unhook.press();
  const paid = again.coins;
  expect(paid).toBeGreaterThan(0);
  unhook.press();
  expect(again.coins).toBe(paid);
  expect(again.life.read(BALANCE)?.paid).toEqual(['job']);
  expect(turn(again.life, balance, again.now())).toBeNull();
  again.visit.city.tick(480);
  expect(turn(again.life, balance, again.now())?.occurrence).toBe(2);
  expect(balanceAt(79.44, 2).level).toBe(false);
});

test('the tile is a clue to the old toll box. It cannot generate another find or wage', () => {
  const s = shift(new SaveShelf('after-mission-6')), plan = order.work.find((w) => w.id === TILE)!;
  const purse = s.visit.earner.person.coins;
  s.do(plan, 'staple');
  s.do(plan, 'tile', 1);
  expect(s.life.read(TILE)?.choice).toBe('toll');
  expect(settle(s.life, plan, () => { throw Error('paid twice'); })).toBe(false);
  expect(s.visit.earner.person.coins).toBe(purse);
});

test('the returning dish hangs from both spans at their joints, even after an entire unattended shift', () => {
  expect(onLine(0, true)).toEqual(kitchen);
  expect(onLine(1, true)).toEqual(catchAt);
  for (let t = 0; t < 2880; t += .5) {
    const turn = loadAt(t);
    if (turn < 0 || turn > 1 || onLine(turn, false).y < 214.15) throw Error('Loose dish at ' + t);
  }
});
