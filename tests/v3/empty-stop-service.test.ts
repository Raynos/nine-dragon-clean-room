import { afterEach, expect, test } from 'vitest';
import hours from '../../story/city-hours.json';
import type { Playing } from '../../pages/one/types';
import { KitchenRail } from '../../src/districts/kitchen-line/empty-stop-rail';
import { settle } from '../../src/zone/city/district';
import { line } from '../../src/rides/city-train';
import { Cord } from '../../src/zone/neighbourhood/kitchen-line/cord';
import { mealFor, WINDOWS } from '../../src/zone/neighbourhood/kitchen-line/jobs';
import { service } from '../../src/zone/neighbourhood/kitchen-line/service';
import { EMPTY } from '../../src/zone/neighbourhood/kitchen-line/supper';
import type { Offer, Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

afterEach(() => { line.out = line.taken = line.wanted = false; settle(() => false); });

function visit(shelf: SaveShelf, id: string, occurrence = 1) {
  settle(k => k === hours.rent);
  const v = shelf.visit(), life = streetLife(v);
  if (!life.read(id)) expect(life.start(id, { step: 'pass', occurrence, where: 'cord' })).toBe(true);
  const hero = { grounded: true, dead: false }, hand = { down: false, paid: 0, writes: 0, near: true };
  const on = { offer: undefined as Offer | undefined, play: undefined as Playing | undefined };
  const fight = { fighting: false };
  let done: ((how: 'lost' | 'done') => void) | undefined;
  const train = new KitchenRail(), station = train.attend(hero);
  const tray = new Cord(), leave = tray.hang(hero);
  const zone = {
    visit: v, game: { hero, sound() {}, camera: { aspect: 1 } }, fight, mmo: { note() {} },
    haul: { gives() { hand.paid++; } }, soon() { hand.writes++; },
    input: { isHeld: () => hand.down, consume() {} },
    plays(p: Playing, then: typeof done) { if (on.play) return false; on.play = p; done = then; return true; },
    near: () => hand.near, get calm() { return !on.play && !fight.fighting; },
    offers(list: Offer[]) { on.offer = list[0]; },
  } as unknown as Zone;
  const run = service(zone);
  const stop = (how: 'done' | 'lost') => {
    const p = on.play; on.play = undefined; p?.stop(); if (p) done?.(how);
  };
  const tick = (n: number) => {
    for (let i = 0; i < n; i++) {
      const dt = 1 / 60;
      train.step(dt); run.tick!(dt);
      const how = on.play?.tick(dt);
      if (how === 'done' || how === 'lost') stop(how);
    }
  };
  return {
    on, hand, fight, train, tray, tick, stop, entry: () => life.read(id)!,
    end() { stop('lost'); run.end!(); leave(); station.stop(); v.keep(); },
  };
}

for (const n of [1, 2, 3]) test('the saved slip calls its own pane after loading, rotation ' + n, () => {
  const s = new SaveShelf(), a = visit(s, WINDOWS, n);
  a.tick(90);
  const stale = a.on.offer!;
  expect(stale.hold).toBeGreaterThan(0);
  expect(a.train.window).toBe(mealFor(n).window);
  a.end();
  const b = visit(s.copy(), WINDOWS);
  b.tick(90);
  expect(b.train.window).toBe(mealFor(n).window);
  stale.press();
  expect(a.on.play || b.on.play).toBeUndefined();
  b.hand.down = true;
  b.on.offer!.press();
  b.tick(90);
  expect(b.on.play?.lens?.(0)).toBeTruthy();
  b.hand.down = false;
  b.tick(3);
  expect(b.on.play).toBeUndefined();
  expect(b.entry().step).toBe('pass');
  b.hand.down = true;
  const offer = b.on.offer!;
  offer.press();
  b.tick(610);
  expect(b.entry().choice).toBe('window');
  expect(b.train.signal('open')).toBe(true);
  expect(b.on.offer || b.on.play).toBeUndefined();
  offer.press();
  b.tick(1600);
  expect(b.train.signal('open')).toBe(false);
  expect(b.hand.paid).toBe(1);
  expect(b.hand.writes).toBe(1);
  b.end();
});

test('a full unassisted stop routes the same order to the clock without a payout', () => {
  const r = visit(new SaveShelf(), EMPTY);
  r.tick(1500);
  expect(r.entry().step).toBe('late');
  expect(r.entry().where).toBe('clock');
  expect(r.hand.paid).toBe(0);
  expect(r.hand.writes).toBe(1);
  r.end();
});

for (const cause of ['wanted', 'taken', 'out', 'left', 'fight'] as const)
  for (const elapsed of [90, 460]) test(cause + ' after ' + elapsed + ' ticks leaves the order intact', () => {
    const s = new SaveShelf(), r = visit(s, EMPTY);
    r.tick(elapsed);
    expect(r.train.signal('open')).toBe(elapsed > 100);
    r.hand.down = true;
    r.on.offer!.press();
    r.tick(12);
    const play = r.on.play!;
    expect(play.lens?.(0)).toBeTruthy();
    if (cause === 'left') r.hand.near = false;
    else if (cause === 'fight') r.fight.fighting = true;
    else line[cause] = true;
    r.tick(1500);
    expect(play.lens?.(0)).toBeNull();
    expect(r.on.offer || r.on.play).toBeUndefined();
    expect(r.entry().step).toBe('pass');
    expect(r.hand.writes).toBe(0);
    r.end();
    expect(streetLife(s.copy().visit()).read(EMPTY)?.step).toBe('pass');
  });
