import { Scene } from 'three/webgpu';
import { expect, it } from 'vitest';
import { people } from '../../src/districts/white-wards/people';
import { STEP, turnOf } from '../../src/districts/white-wards/where';
import { EVERY, STREET } from '../../src/kit/breath';
import { Clock, DAY } from '../../src/zone/clock';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { Shift, climb, crew, slipAt } from '../../src/zone/neighbourhood/white-wards/crew';
import { anchor } from '../../src/zone/neighbourhood/white-wards/signs';
import type { Zone } from '../../src/zone/open';
import { guestsIn } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

it('uses the actual rise and waits for a breath at each numbered clip', () => {
  for (let i = -26; i < 10; i++) {
    const u = climb(i, 2.261), v = climb(i + 1, 2.261);
    expect(v.y - u.y).toBeCloseTo(STEP);
    expect(u.facing).toBeCloseTo((turnOf(i) + 90) * Math.PI / 180);
    for (const axis of ['x','y','z'] as const) expect(climb(i + .99999, 2.261)[axis]).toBeCloseTo(v[axis], 3);
  }
  const start = EVERY * .5;
  expect(slipAt(6 + start, start)).toBeCloseTo(slipAt(6 + EVERY - .01, EVERY - .01));
  for (const n of [6,7]) {
    const p = climb(n, 3.785), a = anchor(n);
    expect(Math.hypot(a.x - p.x, a.z - p.z)).toBeCloseTo(.365);
  }
});

it('takes an unnumbered chair up and back at the height of each step, resting beside the rail', () => {
  const shift = new Shift(), t = STREET.t, landings = new Set<number>();
  let last: typeof shift.spare = null, max = 0, rise = 0, clearance = Infinity;
  try {
    for (let i = 0; i <= 40 * 60; i++) {
      const now = i * EVERY / 60;
      STREET.t = i % 60 * EVERY / 60;
      shift.update(now, 12, false, false);
      const p = shift.spare!, b = slipAt(now);
      if (last) max = Math.max(max, Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z));
      rise = Math.max(rise, shift.oi.pos.y - climb(5, 2.863).y);
      clearance = Math.min(clearance, Math.hypot(p.x, p.z + 140) - 16.57);
      if (p.y - shift.oi.pos.y < 0) landings.add(b);
      last = p;
    }
    expect(landings).toEqual(new Set([6, 7, 8, 9]));
    expect(max).toBeLessThan(.28);
    expect(rise).toBeCloseTo(5 * STEP);
    expect(clearance).toBeGreaterThan(.34);
    shift.update(2, 16, true, false);
    expect(shift.spare).toBeNull();
    shift.update(2, 23, false, false);
    expect(shift.spare).toBeNull();
  } finally { STREET.t = t; }
});

it('keeps three distinct hands in the same city clock on return, without replacing the washer', () => {
  const shift = new Shift(), clock = new Clock({ seed: 151, t: 0 });
  const at = (n: number) => {
    shift.update(n, clock.hour(n), false, false);
    return [...shift.wash, ...shift.clinic];
  };
  const washer = people.stands.filter(a => a.is === 'sheet-washer');
  expect(washer).toHaveLength(4);
  const found = new Set<string>(), turns = new Set<number>();
  let max = 0, copies = 0;
  for (let n = 0; n < DAY; n += .5) {
    const list = at(n), h = clock.hour(n);
    if (list.length !== new Set(list.map(a => a.who.id)).size) copies++;
    max = Math.max(max, list.length);
    if (shift.cart) {
      found.add(shift.loaded ? 'up' : 'down');
      if (shift.riding) {
        found.add('ride');
        if (shift.chun.pos.y !== shift.cart.y || shift.loaded) copies++;
      }
    }
    if (shift.chun.pose === 'eat') found.add('lunch');
    if (shift.tip.pose === 'over') found.add('mangle');
    if (shift.chun.pose === 'points') turns.add(Math.round((shift.chun.pos.y - 331.057) / STEP) - 2);
    if (h < 5 && list.length) copies++;
    const active = washer.filter(a => {
      const [from, to] = a.hours!;
      return from < to ? h >= from && h < to : h >= from || h < to;
    });
    if (active.length !== 1) copies++;
  }
  expect(copies).toBe(0); expect(max).toBe(3);
  expect(found).toEqual(new Set(['up','down','ride','lunch','mangle']));
  expect(turns).toEqual(new Set([7,9,10]));
  const copy = () => at(36).map(a => ({ id: a.who.id, ...a.pos }));
  const before = copy();
  shift.update(37, 18.9, true, false);
  expect(shift.clinic.every(a => a.holds?.[0] === 'bag')).toBe(true);
  expect(shift.cart).toBeNull();
  shift.update(38, 18.9, true, true);
  expect([...shift.clinic, ...shift.wash]).toHaveLength(0);
  expect(copy()).toEqual(before);
});

it('retires both sides of the shift and the trolley on each visit', async () => {
  const visit = new SaveShelf('red-door').visit(), scene = new Scene();
  for (let lap = 0; lap < 2; lap++) {
    const display = new Scenery({ visit, game: { scene }, near: () => true } as unknown as Zone, streetLife(visit));
    crew(display);
    await display.ready();
    const staff = [...guestsIn(scene)];
    expect(staff).toHaveLength(2);
    expect(staff.flatMap(a => a.now(0))).toHaveLength(3);
    display.end();
    expect([...guestsIn(scene)]).toHaveLength(0);
    expect(scene.children).toHaveLength(0);
  }
});
