// Closing the page anywhere, and opening it again.
import { describe, expect, it } from 'vitest';
import { Yard } from '../../pages/zone/yard';
import line from '../../pages/zone/line.json';
import { roll } from '../../src/game/items';
import { Rng } from '../../src/core/rng';
import { comeBack, type Ground } from '../../src/zone/comeback';
import type { Quest } from '../../src/zone/quest';
import { toNext } from '../../src/zone/pay';

const LINE = line as unknown as Quest, DT = 0.1;
class Box { readonly in = new Map<string, string>(); getItem(k: string) { return this.in.get(k) ?? null; } setItem(k: string, v: string) { this.in.set(k, v); } removeItem(k: string) { this.in.delete(k); } copy() { const b = new Box(); for (const [k, v] of this.in) b.in.set(k, v); return b; } }
const open = (shelf: Box): Yard => new Yard(shelf, [LINE], '1', null);
const streets = (y: Yard) => Object.fromEntries(y.visit.streets.places().map((p) => [p, y.visit.streets.at(p)]));
/** the goal, the street, and what is his */
const has = (y: Yard) => ({ goal: y.visit.quests.step('test-line')?.id ?? 'over', street: streets(y), carry: [...y.visit.quests.save.carry], coins: y.visit.earner.person.coins, level: y.visit.earner.person.level, xp: y.visit.earner.person.xp, worn: y.visit.gear.worn, bag: y.visit.gear.bag, hour: y.visit.hour });
const over = (y: Yard): boolean => y.visit.quests.done('test-line');
const finish = (y: Yard, option: string): Yard => { for (let n = 0; n < 4000 && !over(y); n++) y.auto(DT, option); return y; };

describe.each(['her', 'him'])('the mission that ends with %s', (option) => {
  it('closed and opened at every tenth of a second: the same goal, street, belongings and place', () => {
    const shelf = new Box(), y = open(shelf), seen = new Set<string>();
    y.visit.gear.bag.push(roll(new Rng(1), y.visit.gear, 1));
    let fights = 0, rides = 0, calm = { ...y.pos }, n = 0;
    for (; n < 4000 && !over(y); n++) {
      y.auto(DT, option);
      if (!y.fighting) calm = { ...y.pos };
      const box = shelf.copy();
      y.keeper.now();
      const again = open(shelf);
      expect(has(again)).toEqual(has(y));
      expect(again.foes, 'who is down stays down').toBe(y.foes);
      if (y.local) { rides++; expect(again.back.how).toBe('ride'); expect(again.along).toBeCloseTo(y.along); expect(Math.abs(again.pos.x - y.pos.x)).toBeLessThan(1.5); expect(Math.abs(again.pos.y - y.pos.y)).toBeLessThan(1); }
      else { expect(again.back.how).toBe('there'); expect(Math.hypot(again.pos.x - calm.x, again.pos.y - calm.y)).toBeLessThan(0.01); }
      if (y.fighting) fights++;
      seen.add(y.visit.quests.step('test-line')?.id ?? 'over');
      // a crash: nothing was written at the end, only at the last goal or the last thing won
      expect(has(open(box)).goal, `a crash at ${(n * DT).toFixed(1)} s`).toBe(has(y).goal);
    }
    expect(over(y)).toBe(true);
    expect(seen.size, 'every goal was closed on').toBe(9);
    expect(fights, 'ticks closed in a fight').toBeGreaterThan(20);
    expect(rides, 'ticks closed on the moving car').toBeGreaterThan(100);
  });
  it('whoever closes it now and then ends with exactly as much as whoever never does', () => {
    const whole = finish(open(new Box()), option);
    expect(whole.visit.earner.total).toBe(toNext(1));
    // (standing still for three seconds begins again, so it has to be left open that long)
    for (const every of [37, 61, 140]) {
      const shelf = new Box();
      let y = open(shelf);
      for (let n = 1; n < 6000 && !over(y); n++) { y.auto(DT, option); if (n % every === 0) { y.keeper.stop(); y = open(shelf); } }
      expect(over(y), `closed every ${every} ticks`).toBe(true);
      expect(y.visit.earner.total).toBe(whole.visit.earner.total);
      expect(y.visit.earner.person.coins).toBe(whole.visit.earner.person.coins);
      expect(streets(open(shelf))).toEqual(streets(open(shelf)));
      expect(y.visit.streets.at('far-street')).toEqual(whole.visit.streets.at('far-street'));
    }
  });
});

describe('the city was changed under a save', () => {
  const ground = (o: Partial<Ground>): Ground => ({ start: { x: 0, y: 0, z: 0 }, place: () => ({ x: 50, y: 9, z: 0 }), shape: () => 'new', floor: (p) => p, ride: () => null, ...o });
  const spot = { on: 'lane', at: { x: 40, y: 9, z: 2 }, shape: 'old', ride: null };
  it('built differently: the very point all the same, if its floor is still good', () => { expect(comeBack(spot, ground({}))).toEqual({ at: spot.at, how: 'there' }); });
  it('something stands there now: beside it, and with no good floor within 15 m the same street', () => {
    const by = { x: 44, y: 9, z: 2 }; expect(comeBack(spot, ground({ floor: (_, r) => (r > 5 ? by : null) }))).toEqual({ at: by, how: 'beside' });
    expect(comeBack(spot, ground({ floor: (p, r) => (p === spot.at && r <= 15 ? null : p) }))).toEqual({ at: { x: 50, y: 9, z: 0 }, how: 'street' });
    expect(comeBack(spot, ground({ floor: (p) => (p === spot.at ? { ...p, y: 5 } : p) })).how).toBe('street');
  });
  it('unchanged: the very point, unless the floor there is another storey', () => {
    expect(comeBack({ ...spot, shape: 'new' }, ground({})).how).toBe('there');
    expect(comeBack({ ...spot, shape: 'new' }, ground({ floor: (p, r) => (r < 2 ? { ...p, y: p.y - 1.4 } : p) })).how).toBe('beside');
  });
  it('gone: the start', () => { expect(comeBack(spot, ground({ place: () => null })).how).toBe('start'); });
  it('the ride no longer runs: the street below it', () => { expect(comeBack({ ...spot, ride: { id: 'car', at: { x: 0, y: 0, z: 0 }, along: 9 } }, ground({})).how).toBe('street'); });
});
