import { afterEach, expect, it } from 'vitest';
import hours from '../../story/city-hours.json';
import { card } from '../../src/districts/kitchen-line/card';
import { zone } from '../../src/districts/kitchen-line/zone';
import { line } from '../../src/rides/city-train';
import { settle as dress } from '../../src/zone/city/district';
import { stops } from '../../src/zone/neighbourhood/kitchen-line/places';
import { EMPTY, open, supper } from '../../src/zone/neighbourhood/kitchen-line/supper';
import { settle, take, turn } from '../../src/zone/neighbourhood/work';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

afterEach(() => {
  dress(() => false);
  line.wanted = line.taken = false;
});

it('waits for the station door, and stands down when the mission asks for or takes the line', () => {
  dress(id => id === hours.boarding);
  expect(open()).toBe(false);
  dress(id => id === hours.rent);
  expect(open()).toBe(true);
  line.wanted = true;
  expect(open()).toBe(false);
  line.wanted = false;
  line.taken = true;
  expect(open()).toBe(false);
  expect(Object.values(supper.turns).every(t => !t.after && t.at in stops)).toBe(true);
});

it('keeps the original lift, travel post, low platform and roof cord apart', () => {
  const original = zone.hoists![0]!;
  const distance = (a: typeof stops.cord, b: typeof stops.clock) => Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z);
  expect(distance(stops.cord, original.start)).toBeGreaterThan(2.25);
  expect(distance(stops.clock, card.spots.stop!.at)).toBeGreaterThan(3);
  expect(stops.cord.y - stops.clock.y).toBeGreaterThan(19);
  expect(stops.air.z).toBeLessThan(-6.5);
  expect(stops.other.z).toBeGreaterThan(5);
});

const routes = {
  covered: [['side', 1], ['cover'], ['window']],
  turnBack: [['side'], ['call', 1], ['cover'], ['window']],
  high: [['side'], ['call'], ['pass']],
  missed: [['side'], ['call'], ['pass', 1], ['late']],
} as const;

for (const [route, way] of Object.entries(routes)) for (const choice of [0, 1]) {
  const end = choice ? 'table' : 'relay';
  it(route + ' to ' + end + ' survives closing after every step and pays once to this hero', () => {
    let shelf = new SaveShelf();
    const path: readonly (readonly [string, number?])[] = [['boil'], ['flame'], ['punch', 1], ...way, ['supper', choice]];
    for (const [i, [step, index]] of path.entries()) {
      const v = shelf.visit(), life = streetLife(v), now = 5000 * i;
      const t = turn(life, supper, now)!;
      expect(t.step).toBe(step);
      if (step === 'punch') for (const wrong of [0, 2]) {
        expect(take(life, supper, t, wrong, now)?.changed).toBe(false);
        expect(life.read(EMPTY)?.step).toBe(step);
      }
      expect(take(life, supper, t, index ?? 0, now)?.changed).toBe(true);
      expect(take(life, supper, t, index ?? 0, now)).toBeNull();
      v.keep();
      shelf = shelf.copy();
      expect(streetLife(shelf.visit('2')).read(EMPTY)).toBeUndefined();
    }
    const v = shelf.visit(), life = streetLife(v);
    expect(life.read(EMPTY)).toMatchObject({ result: 'won', pending: 'first', choice: end });
    const paid: string[] = [];
    expect(settle(life, supper, kind => { paid.push(kind); v.earner.errand(kind); })).toBe(true);
    v.keep();
    const back = streetLife(shelf.copy().visit());
    expect(settle(back, supper, kind => paid.push(kind))).toBe(false);
    expect(paid).toEqual(['side']);
    expect(turn(back, supper, 86400)).toBeNull();
    expect(back.read(EMPTY)).toMatchObject({ choice: end, paid: ['first'] });
  });
}
