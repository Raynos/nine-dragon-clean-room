// The power of a district in the open city: which street a lamp hangs on (src/zone/city/streets.ts), and the cut (src/zone/open/happens.ts).
import { afterEach, expect, test } from 'vitest';
import { stops as meal } from '../../src/districts/meal-rail/site';
import { stops as watch } from '../../src/districts/engine-watch/site';
import { Power } from '../../src/look/light/power';
import { CARDS, whose } from '../../src/zone/city/district';
import { cityIs } from '../../src/zone/city/now';
import { circuitAt, PARTS, slot, streetsOf } from '../../src/zone/city/streets';
import type { Zone } from '../../src/zone/open';
import { HAPPENINGS, HAPPENS } from '../../src/zone/open/happens';

afterEach(() => { cityIs(null); });
const open = CARDS.filter((c) => c.number > 0), [a, b] = open as [typeof open[0], typeof open[0]], mid = (c: typeof a) => ({ x: (c.box.min.x + c.box.max.x) / 2, y: (c.box.min.y + c.box.max.y) / 2, z: (c.box.min.z + c.box.max.z) / 2 });

test('every district has circuits of its own, and every lamp in it hangs on one of them', () => {
  const taken: number[] = []; for (const c of open.slice(0, 12)) { const first = slot(taken); expect(taken).not.toContain(first); taken.push(first); const s = streetsOf(c, first), { min, max } = c.box; expect(s.streets).toHaveLength(PARTS); for (const at of [[min.x, min.y, min.z], [max.x, max.y, max.z], [max.x + 3, max.y, max.z]] as const) { const k = circuitAt(s, at); expect(k).toBeGreaterThanOrEqual(first); expect(k).toBeLessThan(first + PARTS); } }
  expect(circuitAt(streetsOf(a, 1), [a.box.min.x, a.box.min.y, a.box.min.z])).not.toBe(circuitAt(streetsOf(a, 1), [a.box.max.x, a.box.max.y, a.box.max.z]));
});
test('one district goes dark and comes back, the other keeps its light; and whoever goes out of the city dark is lit again', () => {
  const p = new Power(null, []), one = streetsOf(a, 1), two = streetsOf(b, slot([1])), runs = (secs: number): void => { for (let t = 0; t < secs; t += 0.05) p.tick(0.05); }; p.joins(one); p.joins(two);
  p.turn(a.id, false, 5); runs(1); expect(p.of(a.id)).toBeGreaterThan(0.2); runs(4.2); expect(p.of(a.id)).toBe(0); expect(p.candles(a.id), 'nobody has found his matches yet').toBe(0); runs(2.5); expect(p.candles(a.id)).toBe(1); expect(p.candles(b.id)).toBe(0); expect(p.of(b.id)).toBe(1); expect(p.dark).toBe(true);
  p.turn(a.id, true, 1.5); runs(3); expect(p.of(a.id)).toBe(1); expect(p.candles(a.id), 'blown out').toBe(0); p.turn(a.id, false, 1); runs(2); p.leaves(a.id); expect(p.dark).toBe(false); expect(p.here(mid(a))).toBe(1);
});
test('the cut: back after a minute, at once when a fight begins or a story goes on, by day it is no event, and twenty minutes lie between two', () => {
  const log: boolean[] = [], city = (night: boolean): void => { cityIs({} as never, { where: () => null, round: async () => {}, stands: () => true, phone: false, indoors() {}, weather: { now: 0, dry: () => false, begins() {} }, power: (_, on) => { if (!night) return false; log.push(on); return true; } }); };
  const at = mid(open.find((c) => c.id === 'porters-row')!), clock = { now: 5000 }, state = { calm: true, step: Infinity, clock, game: { hero: { pos: at }, sound() {} } }, zone = state as unknown as Zone, cut = HAPPENINGS.find((h) => h.id === 'power')!; expect(CARDS.filter((c) => c.fails).map((c) => c.id).sort()).toEqual(['engine-watch', 'meal-rail', 'porters-row', 'west-market']);
  for (const place of [watch.bench, watch.east, watch.west, watch.clasp]) {
    expect(whose(place, null)?.id).toBe('engine-watch');
    expect(cut.can(zone, place)).toBe(true);
  }
  for (const place of [meal.cook, meal.brake, meal.bearing]) {
    expect(whose(place, null)?.id).toBe('meal-rail');
    expect(cut.can(zone, place)).toBe(true);
  }
  city(true); expect(cut.can(zone, at)).toBe(true); const other = open.find((c) => !c.fails && CARDS.every((q) => !q.fails || whose(mid(c), null) !== q))!; expect(cut.can(zone, mid(other)), 'not its district').toBe(false); state.step = 20; expect(cut.can(zone, at), 'in a story').toBe(false); state.step = 300; expect(cut.can(zone, at), 'one waits far away').toBe(true); state.step = Infinity;
  let tick = cut.begin(zone), t = 0; while (tick(0.5) === true) t += 0.5; expect(t).toBeGreaterThan(HAPPENS.dark[0] - 2); expect(t).toBeLessThan(HAPPENS.dark[1] + 2); expect(log).toEqual([false, true]);
  clock.now += 1100; expect(cut.can(zone, at)).toBe(false); clock.now += 200; expect(cut.can(zone, at)).toBe(true);
  for (const stops of [() => { state.calm = false; }, () => { state.step = 20; }]) { log.length = 0; tick = cut.begin(zone); tick(1); stops(); expect(tick(0.1)).toBe(false); expect(log).toEqual([false, true]); state.calm = true; state.step = Infinity; }
  tick = cut.begin(zone); tick(1); tick.end!(); expect(log.at(-1), 'he leaves the city').toBe(true); city(false); clock.now += 2000; const was = cut.begin(zone); expect(was(0.1)).toBe('none'); expect(cut.can(zone, at), 'by day it was none').toBe(true);
});
