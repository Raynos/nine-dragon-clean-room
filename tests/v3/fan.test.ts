import { expect, test } from 'vitest';
import type { Lane } from '../../src/zone/neighbourhood/lanes';
import { settle, take, turn } from '../../src/zone/neighbourhood/work';
import { askPair } from '../../src/zone/public/callers';
import { delivery } from '../../src/zone/public/shifts';
import { streetLife } from '../../src/zone/street-life';
import { counters, atCounter } from '../../src/zone/wire/counter';
import { gap } from '../../src/zone/wire/routes';
import { card } from '../../src/districts/hum-street/card';
import { SaveShelf } from './saves/shelf';

const all = Object.values(import.meta.glob<Lane>('../../src/zone/neighbourhood/*/orders.ts', { eager: true, import: 'default' }));
const id = 'tale/hum-street/fan', lane = all.find(l => l.work.some(w => w.id === id));
const ready = () => {
  expect(lane?.name, 'the apprentices need a street-side source for both Night Market deliveries').toBe('Hum Street');
  return lane!;
};
function start(shelf = new SaveShelf('after-mission-6'), work = id) {
  const visit = shelf.visit(), life = streetLife(visit), now = () => visit.city.clock.now;
  const lane = ready(), order = lane.work.find(w => w.id === work)!;
  const read = () => turn(life, order, now())!;
  function press(step: string, index = 0) {
    const t = read();
    expect(t.step).toBe(step);
    expect(lane.stops[t.at]).toBeDefined();
    return take(life, order, t, index, now());
  }
  return { visit, life, read, order, press, now };
}

test('the loose test radio has a separate approach from tuning, the handset and the mender', () => {
  const { stops, work } = ready(), vane = work.find(w => w.id === id)!;
  const first = stops[vane.turns[vane.first]!.at]!;
  const desk = counters().find(d => d.district === 'hum-street')!;
  expect(atCounter(first, desk)).toBe(false);
  expect(gap(desk.at, first)).toBeGreaterThan(2.25);
  expect(gap(desk.radio, first)).toBeGreaterThan(2.25);
  expect(gap(card.spots.bench!.at, first)).toBeGreaterThan(1.45);
  const a = start();
  expect(a.read().started).toBe(false);
  expect(a.life.read(id)).toBeUndefined();
  expect(delivery(a.visit, 'dyer')).toBeUndefined();
  expect(askPair(a.visit)).toBe(false);
});

test.each(['bench','private'])('a real fan order reaches the dyers after an interrupted repair and a title return, %s', choice => {
  const box = new SaveShelf('after-mission-6'), a = start(box);
  const empty = a.read();
  a.press('voice');
  expect(take(a.life, a.order, empty, 0, a.now())).toBeNull();
  expect(a.press('plug')?.reply).toMatch(/still|again/);
  expect(a.read().tool).toMatchObject({ kind: 'bell', aim: 2 });
  a.press('vane');
  expect(a.press('pulse')?.changed).toBe(false);
  expect(a.read().step).toBe('pulse');
  expect(delivery(a.visit, 'dyer')).toBeUndefined();
  a.visit.keep();
  const copy = box.copy(), b = start(copy);
  b.visit.city.tick(681);
  b.press('pulse', 1);
  expect(b.read().tool).toMatchObject({ kind: 'dial', aim: 1 });
  b.press('clip');
  b.press('rib');
  expect(askPair(b.visit)).toBe(false);
  expect(settle(b.life, b.order, () => {})).toBe(false);
  const stale = b.read();
  b.press('pair', choice === 'bench' ? 0 : 1);
  expect(take(b.life, b.order, stale, 1, b.now())).toBeNull();
  b.visit.keep();
  const paid: string[] = [];
  const resumed = start(copy.copy()), c = resumed.life;
  expect(delivery(resumed.visit,'dyer')).toMatchObject({ piece: choice, seen: false });
  expect(settle(c, b.order, k => paid.push(k))).toBe(true);
  expect(settle(c, b.order, k => paid.push(k))).toBe(false);
  expect(askPair(resumed.visit)).toBe(choice === 'private');
  expect(paid).toEqual(['side']);
  expect(b.read()).toBeNull();
});
