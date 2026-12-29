import { expect, test, afterEach } from 'vitest';
import { street } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import type { Zone } from '../../src/zone/open';
import big from '../../src/zone/open/big';
import { daysWork, prepareShift, receiver } from '../../src/zone/public/relay';
import { publicLead } from '../../src/zone/public/wire';
import { advanceAway, unlit } from '../../src/zone/public/away';
import { brake, legTime } from '../../src/zone/public/circuit';
import { SaveShelf } from './saves/shelf';

afterEach(() => { brake(false); street.event = street.soon = null; });

test('the city runner settles an old alarm while no district is on screen and pauses an accepted crossing during story input', async () => {
  const visit = new SaveShelf().visit(), life = streetLife(visit);
  life.start('event/on-the-cart', { occurrence: 1, step: 'warning', due: 80, grace: 12 });
  life.start('event/one-tap', { occurrence: 1, step: 'fill', progress: 15, grace: 13 });
  let kept = 0;
  const o = { place: 'city', visit, played: true, mmo: {}, soon() { kept++; } };
  const running = await big.begin(o as unknown as Zone);
  expect(running?.tick).toBeDefined();
  const tick = (dt: number) => { visit.city.tick(dt); visit.earner.person.played += dt; running?.tick?.(dt); };
  tick(90);
  expect(life.read('event/one-tap')?.grace).toBe(103);
  o.played = false;
  tick(12.5);
  expect(life.read('event/on-the-cart')?.result).toBe('left');
  expect(life.read('event/one-tap')?.result).toBeUndefined();
  tick(1);
  expect(life.read('event/one-tap')).toMatchObject({ result: 'lost', progress: 15 });
  expect(kept).toBeGreaterThan(1);
  running?.end?.();
});

test('the bridge and both ends share one pay cage and one join window', () => {
  const v = new SaveShelf().visit();
  v.earner.person.level = 17;
  expect(daysWork(v, 'cloud-gardens')).toEqual([]);
  streetLife(v).start('event/payday', { step: 'joined', occurrence: 1, progress: 2 });
  expect(daysWork(v, 'cloud-gardens')).toEqual(['payday']);
  expect(daysWork(v, 'kite-roofs')).toEqual(['payday']);
  expect(daysWork(v, 'west-market')).toEqual(['on-the-cart', 'blackout']);
});

test('a crossing hears the preparation. A fresh hero is never charged with ignoring an unseen request', () => {
  const v = new SaveShelf().visit(), life = streetLife(v);
  expect(receiver(v, 'coffin-row')).toBeUndefined();
  v.earner.person.level = 9; v.quests.save.over.push({ id: 'm8', how: 'done' });
  expect(receiver(v, 'coffin-row')).toBe('last-boat-up');
  expect(prepareShift(v, 'last-boat-up')).toBe(true);
  expect(prepareShift(v, 'last-boat-up')).toBe(false);
  expect(publicLead(v, 'coffin-row')).toMatchObject({ id: 'last-boat-up', state: 'warning' });
  v.city.tick(8640); v.earner.person.played += 8640; advanceAway(v, null, false, 8640);
  expect(life.read('event/last-boat-up')).toBeUndefined();
  expect(publicLead(v, 'coffin-row')?.outcome).toBeUndefined();
});

test('a stopped market hoist holds both loads and resumes from exactly the same angle', () => {
  brake(true);
  expect(legTime(8.6, 0.9)).toBe(8.6);
  brake(false);
  expect(legTime(8.6, 0.9)).toBeCloseTo(9.5);
});

test('the blackout is local, honours story lighting, and never cuts the next free night', () => {
  const v = new SaveShelf().visit(), life = streetLife(v);
  v.city.tick(v.city.clock.until(20));
  life.start('event/blackout', { occurrence: 1, step: 'warning', due: 360 });
  expect(unlit(v)).toBe(true);
  v.holdHour(21); expect(unlit(v)).toBe(false);
  v.holdHour(null); v.earner.person.played = 370; v.city.tick(370); advanceAway(v, null, false, 370);
  expect(unlit(v)).toBe(true);
  v.city.tick(v.city.clock.until(7)); advanceAway(v, null, false, 0);
  v.city.tick(v.city.clock.until(20)); expect(unlit(v)).toBe(false);
});

test('the clock keeps moving with an ordinary tracked objective across town', async () => {
  const visit = new SaveShelf().visit(), life = streetLife(visit);
  life.start('event/one-tap',{occurrence:1, step:'warning', due:8});
  const o = { place:'city', visit, mmo:{}, played:false, busy:true, step:1, soon() {} };
  const run = await big.begin(o as unknown as Zone);
  const go = (dt:number) => { visit.city.tick(dt); visit.earner.person.played+=dt; run?.tick?.(dt); };
  go(20);
  expect(life.read('event/one-tap')?.due).toBe(28);
  o.step=415;
  go(9);
  expect(life.read('event/one-tap')?.result).toBe('left');
  run?.end?.();
});
