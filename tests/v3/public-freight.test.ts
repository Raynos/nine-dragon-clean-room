import { expect, test } from 'vitest';
import { advanceAway, aftermath, report, unlit } from '../../src/zone/public/away';
import { daysWork } from '../../src/zone/public/relay';
import { eventKey, freight, incidents, sites } from '../../src/zone/public/sites';
import { atEnd, publicLead, takeEnd, verifyArrival } from '../../src/zone/public/wire';
import { Work } from '../../src/zone/public/work';
import { streetLife } from '../../src/zone/street-life';
import news from '../../src/zone/parts/news';
import { SaveShelf } from './saves/shelf';

const key = eventKey('blackout');
function shift() {
  const box = new SaveShelf(), v = box.visit(), life = streetLife(v);
  v.earner.person.level = 3; v.quests.save.over.push({ id: 'm2', how: 'done' });
  v.city.tick(v.city.clock.until(20));
  const w = new Work('blackout', true); w.begin(10, 9);
  return { w, v, life, box };
}
function press(w: Work, which = 'work') {
  const h = w.actions().find(a => a.id === which)!;
  return w.act(h.id, h.at);
}

test('the freight crew uses its own route, movement and tools, with the same six-minute deadline', () => {
  const { w } = shift();
  expect(w.due).toBe(370);
  expect(w.stop).toEqual(freight[0]); expect(w.stop.at).not.toEqual(sites.blackout[0]!.at);
  expect(press(w)).toBe(true);
  expect(w.actions().some(h => h.id.startsWith('feed-'))).toBe(false);
  expect(w.stop.at.y).toBeCloseTo(215.05);
  expect(press(w)).toBe(true);
  w.tick(4, 14, freight[0]!.at, false, false); expect(w.wind).toBe(0);
  w.tick(10, 24, w.stop.at, false, false);
  expect(w.index).toBe(2); expect(w.stop.at.y).toBeCloseTo(232.55);
  expect(press(w)).toBe(false);
  w.tick(6, 30, w.stop.at, false, false);
  expect(press(w)).toBe(true); expect(w.index).toBe(3);
  expect(press(w, 'rally')).toBe(true);
  expect(w.stop.at.y).toBeCloseTo(254.29);
  expect(press(w)).toBe(true); expect(w.result).toBe('won');
});

test('the public stair, hall and Wire keep one occurrence while the worker crosses the boundary and reloads', () => {
  const { w, v, life, box } = shift();
  press(w); life.start(key, { occurrence: 1, ...w.save() });
  expect(daysWork(v, 'porters-row')).toContain('blackout');
  expect(daysWork(v, 'rope-street')).toContain('blackout');
  expect(daysWork(v, 'west-market')).not.toContain('blackout');
  v.keep();
  const next = box.visit(), saved = streetLife(next).read(key)!;
  expect(saved.who).toBe('freight');
  const again = new Work('blackout', true); again.restore(saved);
  expect(again.stop).toEqual(freight[1]);
  for (const district of ['porters-row', 'rope-street', 'west-market']) {
    expect(publicLead(next, district)).toMatchObject({ occurrence: 1, district: 'porters-row', next: freight[1] });
  }
  expect(takeEnd(next, 'blackout', 1, incidents.blackout.handle)).toBe(true);
  expect(verifyArrival(next, 'Spare Coil', sites.blackout[1]!.at)).toBe(false);
  expect(verifyArrival(next, 'Spare Coil', freight[1]!.at)).toBe(true);
  expect(atEnd(next, 'blackout')).toBe(true);
});

for (const how of ['left', 'lost', 'won'] as const) test('freight ' + how + ' stays local, reports its actual cause and clears at dawn', () => {
  const { w, v, life, box } = shift();
  if (how !== 'left') press(w);
  life.start(key, { occurrence: 1, ...w.save() });
  if (how === 'won') { life.finish(key, 1, { result: how }); report(v, 'blackout', how); }
  v.earner.person.played = 380; v.city.tick(380); advanceAway(v, null, false, 380);
  expect(aftermath(v, 'blackout')).toMatchObject({ result: how, who: 'freight' });
  expect(v.file.mine.get(news).deeds).toHaveLength(1);
  expect(unlit(v, 'west-market')).toBe(false);
  expect(unlit(v, 'porters-row')).toBe(how !== 'won');
  v.keep(); const next = box.visit();
  expect(publicLead(next, 'porters-row')?.outcome?.report).toMatch(/freight|hall|basket/);
  next.city.tick(next.city.clock.until(7)); advanceAway(next, null, false, 0);
  expect(unlit(next, 'porters-row')).toBe(false);
  expect(streetLife(next).read('dawn/blackout')).toMatchObject({ who: 'freight', progress: how === 'left' ? 0 : 1 });
});
