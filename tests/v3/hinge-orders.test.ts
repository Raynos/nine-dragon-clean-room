import { expect, test } from 'vitest';
import { CHUTE, foldOf, HINGE, MAP, RUN } from '../../src/zone/neighbourhood/new-tower/fitter';
import { addresses, stops } from '../../src/zone/neighbourhood/new-tower/stops';
import { door, letter, parcel, rubbing, work } from '../../src/zone/neighbourhood/new-tower/workshop';
import { settle, take, turn, type Work } from '../../src/zone/neighbourhood/work';
import { streetLife } from '../../src/zone/street-life';
import type { Visit } from '../../src/zone/visit';
import { SaveShelf } from './saves/shelf';

function move(v: Visit, w: Work, step: string, index = 0) {
  const life = streetLife(v), now = v.city.clock.now;
  const ticket = turn(life, w, now)!;
  expect(ticket).toMatchObject({ step, manual: true });
  expect(stops).toHaveProperty(ticket.at);
  expect(take(life, w, ticket, index, now)).toMatchObject({ changed: true });
  expect(take(life, w, ticket, index, now)).toBeNull();
  return ticket;
}

test('every step and every fold is on a marked public footway', () => {
  expect(work.map(w => w.id)).toEqual([HINGE, CHUTE, RUN, MAP]);
  for (const w of work) for (const t of Object.values(w.turns)) for (const variant of [t, ...t.later ?? []]) {
    expect(stops).toHaveProperty(variant.at ?? t.at);
    for (const act of variant.acts ?? t.acts) if ('next' in act) expect(w.turns).toHaveProperty(act.next);
  }
  expect(stops.bench.x).toBeLessThan(74);
  expect(stops.crate.y - stops.kite.y).toBeCloseTo(7.21, 1);
  expect(stops.wash.y - stops.chute.y).toBeCloseTo(9.46, 1);
});

test.each(['table', 'shelf'])('a saved %s pays once and leaves the right sign at the station', choice => {
  const saves = new SaveShelf('red-door');
  for (const step of ['sample', 'start', 'sweep', 'ask', 'pin', 'fit']) {
    const v = saves.visit(), life = streetLife(v);
    expect(settle(life, door, () => { throw Error('not fitted'); })).toBe(false);
    move(v, door, step, +(step === 'fit' && choice === 'shelf'));
    v.keep();
  }
  const v = saves.visit(), life = streetLife(v);
  expect(life.read('tale/new-tower/hinge')).toMatchObject({ result: 'won', choice, pending: 'first' });
  expect(settle(life, door, kind => v.earner.errand(kind))).toBe(true);
  v.keep();
  const saved = streetLife(saves.visit());
  expect(saved.read(HINGE)).toMatchObject({ choice, paid: ['first'] });
  expect(turn(saved, door, 99999)).toBeNull();
  expect(settle(saved, door, () => { throw Error('duplicate'); })).toBe(false);
});

test('only clearing the jam starts deliveries, only a new order changes the fold', () => {
  const saves = new SaveShelf('red-door'), v = saves.visit(), life = streetLife(v);
  expect(turn(life, parcel, 99999)).toBeNull();
  move(v, letter, 'jam');
  expect(turn(life, parcel, 99999)).toBeNull();
  move(v, letter, 'slide');
  expect(settle(life, letter, kind => v.earner.errand(kind))).toBe(true);
  expect(turn(life, letter, 99999)).toBeNull();
  v.keep();
  for (const [i, at] of [...addresses, addresses[0]].entries()) {
    const start = saves.visit();
    if (i) {
      start.city.tick(419);
      expect(turn(streetLife(start), parcel, start.city.clock.now)).toBeNull();
      start.city.tick(1);
    }
    const t = move(start, parcel, 'collect');
    expect(t.occurrence).toBe(i + 1);
    expect(t.acts[0].label).toContain(foldOf(i + 1));
    start.keep();
    const resumed = saves.visit(), l = streetLife(resumed);
    resumed.city.tick(550);
    expect(l.read(RUN)).toMatchObject({ where: at, load: foldOf(i + 1) });
    expect(move(resumed, parcel, 'carry').at).toBe(at);
    expect(turn(l, parcel, 99999)).toBeNull();
    expect(settle(l, parcel, kind => resumed.earner.errand(kind))).toBe(true);
    expect(l.read(RUN)).toMatchObject({ choice: foldOf(i + 1), paid: [i ? 'repeat' : 'job'] });
    resumed.keep();
  }
});

test('the kite warns of the stair toll before accepting and again after coming back', () => {
  const saves = new SaveShelf('red-door'), v = saves.visit();
  expect(move(v, rubbing, 'snag').hint).toMatch(/toll men/i);
  v.keep();
  const returned = saves.visit();
  const up = turn(streetLife(returned), rubbing, returned.city.clock.now);
  expect(up).toMatchObject({ step: 'up', at: 'crate', hint: expect.stringMatching(/toll men.*quiet/i) });
});

test('the rubbing leaves the gallery’s original find for the walker', () => {
  const saves = new SaveShelf('red-door'), v = saves.visit(), held = [...v.won.finds];
  for (const step of ['snag', 'up', 'finger', 'wash']) move(v, rubbing, step);
  v.keep();
  const resumed = saves.visit(), l = streetLife(resumed);
  expect(l.read(MAP)).toMatchObject({ result: 'won', choice: 'fold' });
  expect(resumed.won.finds).toEqual(held);
  expect(settle(l, rubbing, () => { throw Error('the parcel still waits'); })).toBe(false);
  expect(turn(l, rubbing, 99999)).toBeNull();
});
