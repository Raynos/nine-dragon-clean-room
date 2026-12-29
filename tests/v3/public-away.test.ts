import { expect, test } from 'vitest';
import { News } from '../../src/news/news';
import { DAY } from '../../src/zone/clock';
import { daylight, aftermath, advanceAway, newSignal, report, unlit } from '../../src/zone/public/away';
import { causes, eventKey, incidents, type PublicCause } from '../../src/zone/public/sites';
import { streetLife } from '../../src/zone/street-life';
import events from '../../src/zone/parts/events';
import news from '../../src/zone/parts/news';
import { SaveShelf } from './saves/shelf';

function signal(id: PublicCause, step: string) {
  const box = new SaveShelf(), v = box.visit(), life = streetLife(v);
  v.earner.person.level = 20;
  const gate = incidents[id].after;
  if (gate) v.quests.save.over.push({ id: gate, how: 'done' });
  life.start(eventKey(id), { occurrence: 1, step, progress: 2, due: 328, grace: 38, where: 'crossing' });
  return { box, v, life };
}

for (const id of causes) for (const [phase, result] of [['warning', 'left'], ['joined', 'lost']] as const) {
  test(id + ' settles the ' + phase + ' on the same played second off the street', () => {
    const { box, v, life } = signal(id, phase), key = eventKey(id);
    v.earner.person.played = 37.5; v.city.tick(37.5);
    advanceAway(v, null, false, 0.5); expect(life.read(key)?.result).toBeUndefined();
    v.earner.person.played += 40; v.city.tick(40);
    advanceAway(v, null, true, 40);
    expect(life.read(key)).toMatchObject({ due: 368, grace: 78 });
    v.keep(); const back = box.visit();
    back.earner.person.played += 6; back.city.tick(6);
    expect(advanceAway(back, id, false, 6)).toBe(false);
    expect(advanceAway(back, null, false, 0)).toBe(true);
    const old = back.file.mine.get(events).been[id];
    expect(old).toEqual({ how: result, won: 0, at: 78 });
    expect(streetLife(back).read(key)).toMatchObject({ result, progress: 2, paid: [] });
    back.keep(); const again = box.visit();
    advanceAway(again, null, false, 0);
    expect(again.file.mine.get(news).deeds).toHaveLength(1);
    expect(again.file.mine.get(news).deeds[0]).toMatchObject({ from: incidents[id].district, at: 78 });
    expect(again.earner.person.coins).toBe(25);
  });
}

test('a witnessed loss and its repair have exactly one news deed each at local, ten and thirty minutes', () => {
  const { v, life } = signal('on-the-cart', 'push');
  life.finish('event/on-the-cart', 1, { result: 'lost' });
  report(v, 'on-the-cart', 'lost'); report(v, 'on-the-cart', 'lost');
  const words = new News(v.file.mine.get(news), { 'west-market': ['dragon-gate'] }, v.city.clock);
  expect(words.known('west-market')).toHaveLength(1);
  expect(words.known('dragon-gate')).toHaveLength(0);
  v.city.tick(600); expect(words.known('dragon-gate')).toHaveLength(1);
  expect(words.known('riverside')).toHaveLength(0);
  v.city.tick(1200); expect(words.known('riverside')).toHaveLength(1);
  life.mend('event/on-the-cart', 1, 'boards'); report(v, 'on-the-cart', 'won');
  expect(v.file.mine.get(news).deeds).toHaveLength(2);
  expect(aftermath(v, 'on-the-cart')).toMatchObject({ result: 'lost', repaired: 'boards' });
  expect(life.start('event/on-the-cart', { step: 'warning', occurrence: 2 })).toBe(true);
  expect(aftermath(v, 'on-the-cart')).toMatchObject({ result: 'lost', repaired: 'boards' });
});

test('the flood door shuts an open offer, never one nobody had seen', () => {
  const { v } = signal('last-boat-up', 'warning');
  v.quests.save.over.push({ id: 'm9', how: 'done' });
  advanceAway(v, null, false, 0);
  expect(aftermath(v, 'last-boat-up')?.result).toBe('left');
  const fresh = new SaveShelf().visit(); fresh.quests.save.over.push({ id: 'm9', how: 'done' });
  advanceAway(fresh, null, false, 0);
  expect(aftermath(fresh, 'last-boat-up')).toBeUndefined();
  expect(newSignal(fresh, 'last-boat-up')).toBe(false);
});

test('a blackout needs free night and a witnessed shift. Grounded work persists at dawn', () => {
  const box = new SaveShelf(), v = box.visit();
  v.earner.person.level = 5;
  expect(newSignal(v, 'blackout')).toBe(false);
  v.quests.save.over.push({ id: 'm2', how: 'done' });
  v.city.tick(v.city.clock.until(20)); v.holdHour(20); expect(newSignal(v, 'blackout')).toBe(false);
  v.holdHour(null); expect(newSignal(v, 'blackout')).toBe(true);
  const life = streetLife(v);
  life.start('event/blackout', { step: 'isolate', occurrence: 1, progress: 1 });
  life.finish('event/blackout', 1, { result: 'lost' }); report(v, 'blackout', 'lost');
  expect(daylight(v)).toBe(false);
  v.city.tick(v.city.clock.until(6.01)); expect(daylight(v)).toBe(true);
  advanceAway(v, null, false, 0);
  v.keep();
  expect(streetLife(box.visit()).read('dawn/blackout')).toMatchObject({ result: 'won', choice: 'pairs', progress: 1 });
  expect(aftermath(box.visit(), 'blackout')?.result).toBe('lost');
});

for (const [result, load] of [['left','missed-trade'],['lost','double-carry'],['won','open']] as const)
  test('a whole skipped day closes a '+result+' night without cutting the next shift', () => {
    const {box,v,life} = signal('blackout','warning');
    v.city.tick(v.city.clock.until(20));
    life.finish('event/blackout',1,{ result }); report(v,'blackout',result);
    expect(unlit(v)).toBe(result!=='won');
    v.holdHour(11); advanceAway(v,null,true,0);
    expect(life.read('dawn/blackout')).toBeUndefined();
    v.holdHour(null);
    v.city.tick(v.city.clock.until(5.99));
    expect(advanceAway(v,null,false,0)).toBe(false);
    expect(unlit(v)).toBe(result!=='won');
    v.keep();
    const back = box.visit();
    back.city.tick(DAY);
    expect(daylight(back)).toBe(false);
    expect(unlit(back)).toBe(false);
    expect(advanceAway(back,null,false,0)).toBe(true);
    expect(advanceAway(back,null,false,0)).toBe(false);
    expect(streetLife(back).read('dawn/blackout')).toMatchObject({ occurrence:1, load, progress:2 });
    expect(aftermath(back,'blackout')?.result).toBe(result);
    expect(back.file.mine.get(news).deeds).toHaveLength(1);
  });
