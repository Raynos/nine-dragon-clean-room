import { expect, it } from 'vitest';
import { STEP } from '../../src/districts/white-wards/where';
import { settle, take, turn, type Work } from '../../src/zone/neighbourhood/work';
import { near, route, stops } from '../../src/zone/neighbourhood/white-wards/places';
import { bell, CHAIR, chair, eye, round, sheet } from '../../src/zone/neighbourhood/white-wards/work';
import jobs from '../../src/zone/parts/jobs';
import { streetLife } from '../../src/zone/street-life';
import type { Visit } from '../../src/zone/visit';
import { SaveShelf } from './saves/shelf';

function act(visit: Visit, w: Work, step: string, option = 0): void {
  const life = streetLife(visit), now = visit.city.clock.now, t = turn(life, w, now)!;
  expect(t?.step).toBe(step);
  expect(stops).toHaveProperty(t.at);
  const r = take(life, w, t, option, now);
  expect(r?.changed).toBe(!('tryAgain' in t.acts[option]));
  if (r?.changed) expect(take(life, w, t, option, now)).toBeNull();
}
function up(visit: Visit): void {
  for (const step of ['ask', 'lift', 'look', 'wind']) act(visit, chair, step);
}

it('keeps the meter stop outside the public handover and every chair on the right floor', () => {
  expect(stops.meter).toMatchObject({ x: 74.97, y: 215.05 });
  expect(stops.meter.z).toBeCloseTo(-137.4);
  expect(Math.hypot(stops.meter.x - 74.3, stops.meter.z + 139.8)).toBeGreaterThan(2.25);
  for (const [a,b,c] of [route(1), route(2), route(3)]) {
    expect(stops[b].y - stops[a].y).toBeCloseTo(STEP);
    expect(stops[c].y - stops[b].y).toBeCloseTo(STEP);
    expect(near(stops[a], { ...stops[a], y: stops[b].y })).toBe(false);
  }
  expect(stops.eye.y - stops.frame.y).toBeCloseTo(4.6);
});

for (const choice of ['return', 'seats']) it('keeps the ' + choice + ' after a reload without advancing the original queue or supply', () => {
  const shelf = new SaveShelf('red-door'), v = shelf.visit(), old = structuredClone(v.file.hero.get(jobs));
  up(v);
  act(v, chair, 'meter', choice === 'return' ? 0 : 1);
  expect(settle(streetLife(v), chair, () => { throw Error('Paid before fitting'); })).toBe(false);
  v.keep();
  const back = shelf.visit(), life = streetLife(back);
  for (const step of choice === 'return' ? ['tie'] : ['one','two','three']) act(back, chair, step);
  expect(life.read(CHAIR)).toMatchObject({ choice, result: 'won', pending: 'first' });
  const wallet = back.earner.person.coins;
  expect(settle(life, chair, kind => back.earner.errand(kind))).toBe(true);
  expect(back.earner.person.coins).toBeGreaterThan(wallet);
  back.keep();
  const last = shelf.visit(), saved = streetLife(last);
  expect(last.file.hero.get(jobs)).toEqual(old);
  expect(saved.read('job/supply/light')).toBeUndefined();
  expect(saved.read(CHAIR)?.paid).toEqual(['first']);
  expect(turn(saved, chair, 99999)).toBeNull();
  expect(settle(saved, chair, () => { throw Error('Paid on resume'); })).toBe(false);
  expect(streetLife(shelf.visit('2')).read(CHAIR)).toBeUndefined();
});

it('requires the reversed seam and leaves the existing find and its pockets to the original owner', () => {
  const box = new SaveShelf('red-door'), v = box.visit(), life = streetLife(v);
  const found = [...v.won.finds];
  act(v, sheet, 'wash');
  for (const i of [0,2,1]) act(v, sheet, 'match', i);
  act(v, sheet, 'press');
  act(v, sheet, 'bring');
  expect(settle(life, sheet, kind => v.earner.errand(kind))).toBe(true);
  expect(turn(life, sheet, 99999)).toBeNull();
  for (const work of [bell, eye]) {
    act(v, work, work.first);
    act(v, work, work === bell ? 'bell' : 'high');
    expect(life.read(work.id)?.paid).toEqual([]);
    expect(settle(life, work, () => { throw Error('Paid secret'); })).toBe(false);
  }
  expect(v.won.finds).toEqual(found);
});

it('remembers the middle landing and changes the climb only after settlement and a full shift', () => {
  const box = new SaveShelf('red-door'), v = box.visit();
  expect(turn(streetLife(v), round, 0)).toBeNull();
  up(v);
  act(v, chair, 'meter');
  act(v, chair, 'tie');
  let walker = v;
  for (let occurrence = 1; occurrence <= 3; occurrence++) {
    act(walker, round, 'join');
    const loaded = turn(streetLife(walker), round, walker.city.clock.now)!;
    expect(loaded.at).toBe(route(occurrence)[0]);
    act(walker, round, 'carry');
    walker.keep();
    walker = box.visit();
    const life = streetLife(walker), now = walker.city.clock.now;
    expect(turn(life, round, now)?.at).toBe(route(occurrence)[1]);
    expect(take(life, round, loaded, 0, now)).toBeNull();
    act(walker, round, 'resume');
    expect(turn(life, round, now + 9999)).toBeNull();
    expect(settle(life, round, kind => walker.earner.errand(kind))).toBe(true);
    expect(life.read(round.id)?.paid).toEqual([occurrence > 1 ? 'repeat' : 'job']);
    walker.city.tick(719);
    expect(turn(life, round, walker.city.clock.now)).toBeNull();
    walker.city.tick(1);
  }
});
