import { expect, test } from 'vitest';
import { Wheel, BEAT } from '../../src/districts/engine-row/beat';
import type { Lane } from '../../src/zone/neighbourhood/lanes';
import { Sight } from '../../src/zone/neighbourhood/engine-row/beat';
import { breath, GAPS, links, LINKS, meal, MEAL, spoke, SPOKE } from '../../src/zone/neighbourhood/engine-row/orders';
import { stops } from '../../src/zone/neighbourhood/engine-row/places';
import { CLASP, RELAY } from '../../src/zone/neighbourhood/engine-watch/orders';
import { settle, take, turn, type Work } from '../../src/zone/neighbourhood/work';
import { delivery } from '../../src/zone/public/shifts';
import { streetLife } from '../../src/zone/street-life';
import type { Visit } from '../../src/zone/visit';
import { sail } from '../../src/zone/wire/wind';
import { SaveShelf } from './saves/shelf';
const street = Object.values(import.meta.glob<{ default: Lane }>('../../src/zone/neighbourhood/*/orders.ts', { eager: true })).map(m => m.default);
const engine = street.find(lane => lane.name === 'Engine Row');
const id = 'tale/engine-row/gaps';

test('Engine Row has its own tale and both jobs alongside the existing Roof Watch', () => {
  expect(engine?.work.filter(w => w.kind === 'side').map(w => w.id)).toEqual([id]);
  expect(engine?.work.filter(w => w.kind === 'job')).toHaveLength(2);
  const ids = street.flatMap(lane => lane.work.map(w => w.id));
  expect(ids).toContain('secret/engine/clasp');
  expect(new Set(ids).size).toBe(ids.length);
});

function choose(v: Visit, w: Work, step: string, which = 0) {
  const life = streetLife(v), now = v.city.clock.now;
  const ticket = turn(life, w, now)!;
  expect(ticket?.step).toBe(step);
  expect(stops).toHaveProperty(ticket.at);
  const result = take(life, w, ticket, which, now)!;
  expect(result.changed).toBe(!('tryAgain' in ticket.acts[which]));
  if (result.changed) expect(take(life, w, ticket, which, now)).toBeNull();
}

for (const choice of ['edge', 'pair']) test('a saved ' + choice + ' leaves one wage and the right public handoff', () => {
  const box = new SaveShelf('red-door'), start = box.visit(), life = streetLife(start);
  for (const step of ['cup', 'chalk', 'first', 'second', 'third']) choose(start, breath, step);
  choose(start, breath, 'weave', 0);
  expect(life.read(GAPS)?.step).toBe('weave');
  choose(start, breath, 'weave', 1);
  choose(start, breath, 'method', choice === 'edge' ? 0 : 1);
  expect(settle(life, breath, () => { throw Error('Early payment'); })).toBe(false);
  start.keep();
  const finish = box.visit();
  if (choice === 'pair') {
    choose(finish, breath, 'pin');
    choose(finish, breath, 'set');
  } else choose(finish, breath, 'turn');
  expect(delivery(finish, 'seam')).toBeUndefined();
  expect(delivery(finish, 'kite')).toBeUndefined();
  choose(finish, breath, 'fit', choice === 'pair' ? 1 : 0);
  finish.keep();
  const again = box.visit(), wallet = again.earner.person.coins, book = streetLife(again);
  expect(book.read(GAPS)).toMatchObject({ result: 'won', choice, pending: 'first', paid: [] });
  expect(delivery(again, choice === 'edge' ? 'seam' : 'kite')?.piece).toBe(choice);
  expect(delivery(again, choice === 'edge' ? 'kite' : 'seam')).toBeUndefined();
  expect(sail(again).words).toContain(choice === 'edge' ? 'loose sail' : 'balanced pair');
  const pay = () => settle(book, breath, kind => { again.earner.errand(kind); });
  expect(pay()).toBe(true); expect(pay()).toBe(false);
  expect(again.earner.person.coins).toBeGreaterThan(wallet);
  again.keep();
  const paid = box.visit(), after = streetLife(paid);
  expect(paid.earner.person.coins).toBe(again.earner.person.coins);
  expect(after.read(GAPS)?.paid).toEqual(['first']);
  expect(turn(after, breath, paid.city.clock.now + 99999)).toBeNull();
  expect(settle(after, breath, () => { throw Error('Duplicate'); })).toBe(false);
  expect(streetLife(box.visit('2')).read(GAPS)).toBeUndefined();
});

test('the keeper accepts only the long interval. The mirrors never grant the watch’s clasp or its wages', () => {
  const box = new SaveShelf('red-door'), visit = box.visit(), life = streetLife(visit);
  choose(visit, links, 'borrow');
  for (const which of [0, 2, 1]) choose(visit, links, 'test', which);
  choose(visit, links, 'draw');
  choose(visit, links, 'tug');
  expect(life.read(LINKS)?.pending).toBe('job');
  expect(settle(life, links, kind => visit.earner.errand(kind))).toBe(true);
  expect(turn(life, links, 99999)).toBeNull();
  for (const step of ['sight', 'turn', 'climb', 'high', 'top']) choose(visit, spoke, step);
  visit.keep();
  const other = streetLife(box.visit());
  expect(other.read(SPOKE)).toMatchObject({ result: 'won', choice: 'reflected', paid: [] });
  expect(other.read(RELAY)).toBeUndefined();
  expect(other.read(CLASP)).toBeUndefined();
  expect(settle(other, spoke, () => { throw Error('The stoker owns this'); })).toBe(false);
});

test('the second shift changes the sheltered wheel and never pays a stale tray', () => {
  const box = new SaveShelf('red-door'), visit = box.visit(), life = streetLife(visit);
  choose(visit, meal, 'order');
  const old = turn(life, meal, visit.city.clock.now)!;
  expect(old.at).toBe('five');
  choose(visit, meal, 'carry');
  expect(turn(life, meal, 99999)).toBeNull();
  settle(life, meal, kind => visit.earner.errand(kind));
  expect(life.read(MEAL)?.paid).toEqual(['job']);
  visit.keep();
  const resumed = box.visit(), next = streetLife(resumed);
  resumed.city.tick(479);
  expect(turn(next, meal, resumed.city.clock.now)).toBeNull();
  resumed.city.tick(1);
  choose(resumed, meal, 'order');
  expect(turn(next, meal, resumed.city.clock.now)).toMatchObject({ at: 'three', occurrence: 2 });
  expect(take(next, meal, old, 0, resumed.city.clock.now)).toBeNull();
  choose(resumed, meal, 'carry');
  expect(settle(next, meal, kind => resumed.earner.errand(kind))).toBe(true);
  expect(next.read(MEAL)).toMatchObject({ choice: 'three', paid: ['repeat'] });
});

test('the working sight tracks Five’s real pulse, remains readable under a brake or storm and changes the local draft only', () => {
  const wheel = new Wheel('five'), sight = new Sight(), seen = [0, 0, 0];
  const dt = 1 / 120, period = Math.round(BEAT / dt);
  for (let i = 1; i <= period * 3; i++) {
    wheel.tick(dt);
    sight.sample(i * dt, wheel.gust, 0);
    if (i > period * 2) {
      expect(sight.practice).toBe(false);
      for (let j = 0; j < 3; j++) if (sight.shade(j) >= 0) seen[j]++;
      if (wheel.gust > .3) expect(sight.quiet).toBe(false);
      if (sight.pressure > 0 && sight.pressure < 1) {
        expect(sight.pull('edge')).toBeLessThan(sight.pressure);
        expect(sight.pull('pair')).toBeGreaterThan(sight.pressure);
      }
      expect(sight.shade(0)).toBe(sight.shade(2, true));
    }
  }
  expect(seen[0]).toBe(seen[1]);
  expect(Math.abs(seen[2] - seen[1] * 3)).toBeLessThan(4);
  sight.sample(3 * BEAT + .02, 2.6, 1.4);
  expect(sight.practice).toBe(true);
  wheel.braked = true;
  let ready = false;
  for (let i = 1; i < period * 6; i++) {
    wheel.tick(dt);
    sight.sample(3 * BEAT + i * dt, wheel.gust, 0);
    if (i > 5 * period && sight.quiet && sight.practice) ready = true;
  }
  expect(wheel.gust).toBe(0); expect(ready).toBe(true);
});
