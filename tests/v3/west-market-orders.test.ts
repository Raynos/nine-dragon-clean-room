import { expect, test } from 'vitest';
import { BASKET, basket, marks } from '../../src/zone/neighbourhood/west-market/basket';
import { POLE, goods, pole, towel } from '../../src/zone/neighbourhood/west-market/jobs';
import { shoe } from '../../src/zone/neighbourhood/west-market/shoe';
import { stops } from '../../src/zone/neighbourhood/west-market/stops';
import { settle, take, turn, type Work } from '../../src/zone/neighbourhood/work';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function journey() {
  const shelf = new SaveShelf('after-mission-6');
  let visit = shelf.visit();
  let life = streetLife(visit);
  const paid: string[] = [];
  const pay = (work: Work) => settle(life, work, k => paid.push(k));
  const ticket = (work: Work) => turn(life, work, visit.city.clock.now);
  function step(work: Work, expected: string, index = 0) {
    const t = ticket(work)!;
    expect(t?.step).toBe(expected);
    expect(stops).toHaveProperty(t.at);
    expect(take(life, work, t, index, visit.city.clock.now)?.changed).toBe(true);
    visit.keep();
    visit = shelf.visit();
    life = streetLife(visit);
    expect(take(life, work, t, index, visit.city.clock.now)).toBeNull();
    return life.read(work.id)!;
  }
  return { paid, pay, ticket, step, get visit() { return visit; }, get life() { return life; } };
}

for (const line of ['bell', 'clear', 'low'] as const) test('both handles and the ' + line + ' route survive a reload after every use', () => {
  const j = journey();
  expect(j.life.read(BASKET)).toBeUndefined();
  expect(j.ticket(basket)?.step).toBe('pebble');
  expect(j.life.read(BASKET)).toBeUndefined();
  for (const step of ['pebble', 'left', 'short', 'right', 'long', 'wrap']) j.step(basket, step);
  expect(marks[basket.turns.short.tool!.aim]).toBe('short zero');
  expect(marks[basket.turns.long.tool!.aim]).toBe('long zero');
  expect(j.life.read(BASKET)?.load).toBe('lead');
  j.step(basket, 'spoon', line === 'low' ? 1 : 0);
  if (line === 'low') for (const step of ['gate', 'quiet', 'match']) j.step(basket, step);
  else {
    j.step(basket, 'brass');
    j.step(basket, 'threat', line === 'clear' ? 1 : 0);
    j.step(basket, line);
  }
  expect(j.life.read(BASKET)).toMatchObject({ result: 'won', choice: line === 'low' ? 'low' : 'public' });
  expect(j.pay(basket)).toBe(true);
  expect(j.pay(basket)).toBe(false);
  expect(j.paid).toEqual(['side']);
  expect(j.ticket(basket)).toBeNull();
});

test('both ends of three different loads, each with all five rests and a return wait', () => {
  const j = journey();
  expect(j.ticket(pole)).toBeNull();
  for (const step of ['lost', 'lift', 'snag', 'back']) j.step(towel, step);
  expect(j.pay(towel)).toBe(true);
  const collected: string[] = [];
  for (const choice of [0, 1, 0]) {
    const order = j.step(pole, 'pair', choice);
    collected.push(goods(order.occurrence));
    expect(order.who).toBe(choice ? 'lower' : 'upper');
    for (let leg = 0; leg < 6; leg++) {
      j.step(pole, 'lift' + leg);
      j.step(pole, 'go' + leg);
    }
    expect(j.pay(pole)).toBe(true);
    expect(j.pay(pole)).toBe(false);
    expect(j.ticket(pole)).toBeNull();
    const then = j.life.read(POLE)!.updated;
    expect(turn(j.life, pole, then + 179)).toBeNull();
    j.visit.city.clock.tick(181);
  }
  expect(collected).toEqual(['shutter', 'rail', 'yoke']);
  expect(j.paid).toEqual(['job', 'job', 'job', 'job']);
});

test('the bright thread and the shoe do not pay out the original lookout a second time', () => {
  const j = journey();
  const coins = j.visit.earner.person.coins;
  for (const step of ['knot', 'lodge', 'radio', 'shoe', 'rack', 'seat']) j.step(shoe, step);
  expect(j.pay(shoe)).toBe(false);
  expect(j.paid).toEqual([]);
  expect(j.visit.earner.person.coins).toBe(coins);
  expect(j.ticket(shoe)).toBeNull();
});
