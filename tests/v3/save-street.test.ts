import { expect, test } from 'vitest';
import { DAY } from '../../src/zone/clock';
import events from '../../src/zone/parts/events';
import part from '../../src/zone/parts/street-life';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

const bowl = 'tale/well/bowl', rush = 'event/last-boat', porter = 'worker/west/porter';

test('an existing save owes no reply or reward for a tale its player has never seen', () => {
  const box = new SaveShelf('after-mission-6'), v = box.visit();
  const life = streetLife(v);
  expect(life.read(bowl)).toBeUndefined();
  expect(life.finish(bowl, 1, { result: 'left' })).toBe(false);
  expect(life.pay(bowl, 1, 'job', () => { throw Error('unearned'); })).toBe(false);
  expect(v.keep()).toBe('kept');
  expect(streetLife(box.visit()).read(bowl)).toBeUndefined();
  expect(box.visit().quests.chose('m6', 'cart')).toBe('cut');
});

test('a shipment has one load and a stable point to resume, even after switching heroes and reloading twice', () => {
  const box = new SaveShelf('red-door'), one = box.visit(), life = streetLife(one);
  one.holdHour(21);
  expect(life.start(porter, { occurrence: 1, step: 'load', who: 'mei', where: 'bench', load: 'three-bowls' })).toBe(true);
  expect(life.start(porter, { occurrence: 2, step: 'another-load' })).toBe(false);
  one.city.tick(21);
  expect(life.advance(porter, 1, { step: 'relay', where: 'hatch', progress: 2, due: 450 })).toBe(true);
  expect(life.advance(porter, 1, { step: 'relay', where: 'hatch', progress: 2, due: 450 })).toBe(false);
  const at = one.city.clock.now;
  expect(one.keep()).toBe('kept');
  const two = box.visit('2');
  expect(streetLife(two).read(porter)).toBeUndefined();
  two.city.tick(DAY); two.keep();
  const resumed = box.visit();
  expect(resumed.hour).toBe(21);
  expect(resumed.city.clock.now).toBeCloseTo(at + DAY);
  const a = streetLife(resumed);
  expect(a.read(porter)).toMatchObject({ occurrence: 1, step: 'relay', where: 'hatch', progress: 2, who: 'mei', load: 'three-bowls', due: 450, updated: at });
  expect(a.advance(porter, 1, { step: 'hand-over', due: null, who: 'tai', progress: 3 })).toBe(true);
  expect(resumed.keep()).toBe('kept');
  expect(streetLife(box.visit()).read(porter)).toMatchObject({ step: 'hand-over', due: null, who: 'tai', where: 'hatch', load: 'three-bowls' });
});

for (const choice of ['felt', 'bench']) test('the ' + choice + ' choice and a pending receipt survive two interrupted returns', () => {
  const box = new SaveShelf('after-mission-2'), v = box.visit(), first = streetLife(v);
  expect(first.start(bowl, { occurrence: 1, step: 'brake' })).toBe(true);
  expect(first.finish(bowl, 1, { result: 'won', choice, news: 'kitchen', pending: 'first' })).toBe(true);
  expect(v.keep()).toBe('kept');
  const back = box.visit(), second = streetLife(back), money = back.earner.person.coins;
  expect(second.finish(bowl, 1, { result: 'lost', choice: 'changed' })).toBe(false);
  expect(second.start(bowl, { occurrence: 2, step: 'brake' })).toBe(false);
  expect(second.pay(bowl, 1, 'repeat', () => { throw Error('wrong receipt'); })).toBe(false);
  expect(second.pay(bowl, 1, 'first', () => {
    expect(streetLife(back).pay(bowl, 1, 'first', () => { throw Error('recursive'); })).toBe(false);
    back.earner.take({ coins: 7, xp: 0 });
  })).toBe(true);
  expect(second.reported(bowl, 1, 'another-news')).toBe(false);
  expect(second.reported(bowl, 1, 'kitchen')).toBe(true);
  expect(back.keep()).toBe('kept');
  const home = box.visit(), third = streetLife(home);
  expect(third.read(bowl)).toMatchObject({ choice, paid: ['first'], result: 'won' });
  expect(third.read(bowl)?.pending).toBeUndefined(); expect(third.read(bowl)?.news).toBeUndefined();
  expect(third.start(bowl, { occurrence: 1, step: 'again' })).toBe(false);
  expect(third.advance(bowl, 1, { step: 'reopened' })).toBe(false);
  expect(third.pay(bowl, 1, 'first', () => { throw Error('already received'); })).toBe(false);
  expect(third.pay(bowl, 1, 'job', () => { throw Error('same action'); })).toBe(false);
  expect(home.earner.person.coins).toBe(money + 7);
  expect(home.keep()).toBe('kept'); expect(box.visit().earner.person.coins).toBe(money + 7);
});

test('the alarm nobody answered keeps its original outcome after a mend and a later occurrence rejects stale actions', () => {
  const box = new SaveShelf('old-stair'), v = box.visit(), life = streetLife(v);
  const played = v.earner.person.played;
  life.start(rush, { occurrence: 8, step: 'bell', due: played + 45 });
  expect(v.keep()).toBe('kept');
  const again = box.visit(), next = streetLife(again);
  expect(next.read(rush)?.due).toBe(played + 45);
  expect(next.read(rush)?.result).toBeUndefined();
  again.earner.person.played += 46;
  expect(next.finish(rush, 8, { result: 'left', choice: 'ladder' })).toBe(true);
  expect(next.pay(rush, 8, 'first', () => { throw Error('no win'); })).toBe(false);
  expect(next.mend(rush, 8, 'knot')).toBe(true);
  expect(next.mend(rush, 8, 'another knot')).toBe(false);
  let jobs = 0;
  expect(next.pay(rush, 8, 'repair', () => { ++jobs; })).toBe(true);
  again.keep();
  const after = streetLife(box.visit());
  expect(after.read(rush)).toMatchObject({ result: 'left', choice: 'ladder', repaired: 'knot' });
  expect(after.pay(rush, 8, 'repair', () => { ++jobs; })).toBe(false);
  expect(after.start(rush, { occurrence: 9, step: 'bell' })).toBe(true);
  expect(after.finish(rush, 8, { result: 'won' })).toBe(false);
  expect(after.read(rush)?.result).toBeUndefined(); expect(jobs).toBe(1);
});

test('a failed grant can resume and a future part stays intact', () => {
  const box = new SaveShelf(), v = box.visit(), life = streetLife(v);
  life.start(bowl, { occurrence: 1, step: 'latch' });
  life.finish(bowl, 1, { result: 'won', pending: 'first' });
  expect(() => life.pay(bowl, 1, 'first', () => { throw Error('unavailable'); })).toThrow('unavailable');
  expect(life.read(bowl)?.pending).toBe('first');
  expect(life.pay(bowl, 1, 'first', () => {})).toBe(true);
  v.keep();
  const key = 'both-hands.mine.1', saved = JSON.parse(box.getItem(key)!);
  const other = { v: 2, neverSeen: [12, 77], entries: { [bowl]: { step: 'future' } } };
  saved.parts[part.id] = other; box.setItem(key, JSON.stringify(saved));
  const next = box.visit(); expect(streetLife(next).start(bowl, { occurrence: 2, step: 'latch' })).toBe(false);
  next.keep(); expect(JSON.parse(box.getItem(key)!).parts[part.id]).toEqual(other);
});

test('a seeded week of district changes has identical handoffs whether it is visited continuously or loaded out of order', () => {
  const a = new SaveShelf('after-mission-2'), b = new SaveShelf('after-mission-2');
  const kept = a.visit(), route = ['worker/tea', 'worker/wood', 'worker/felt'];
  for (let day = 1; day <= 7; day++) {
    const cold = b.visit();
    for (const v of [kept, cold]) {
      const life = streetLife(v); v.city.tick(DAY);
      for (const id of (v === kept ? route : [...route].reverse())) {
        const recipient = (v.city.clock.seed + v.city.clock.day()) % 3;
        life.start(id, { step: 'load', occurrence: day });
        life.advance(id, day, { step: 'return', who: route[recipient], progress: day });
        life.finish(id, day, { result: 'won' });
      }
      expect(v.keep()).toBe('kept');
    }
  }
  expect(streetLife(a.visit()).read(route[0])?.progress).toBe(7);
  expect(a.visit().file.mine.get(part)).toEqual(b.visit().file.mine.get(part));
  expect(b.visit().file.mine.get(events).been).toEqual({});
});
