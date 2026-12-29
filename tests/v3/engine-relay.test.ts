import { Group } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Page } from '../../src/menu/data';
import type { Offer, Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { turn } from '../../src/zone/neighbourhood/work';
import { cableHeight, LINE, LOUVRES, stops } from '../../src/districts/engine-watch/site';
import { destination, origin, position, reading, TRAVEL } from '../../src/zone/neighbourhood/engine-watch/line';
import { CLASP, RELAY, relay } from '../../src/zone/neighbourhood/engine-watch/orders';
import { HatPin, WatchView } from '../../src/zone/neighbourhood/engine-watch/view';
import { workshop } from '../../src/zone/neighbourhood/engine-watch/workshop';
import { SaveShelf } from './saves/shelf';

function shift(shelf: SaveShelf) {
  const visit = shelf.visit(), life = streetLife(visit), hero = { pos: { ...stops.bench }, grounded: true };
  const scene = new Group(), head = new Group(), sounds: string[] = [], receipts: number[] = [], messages: string[] = [];
  let offers: readonly Offer[] = [], menu: Page | null = null;
  const zone = {
    visit, calm: true,
    game: {
      hero, scene, sound(s: string) { sounds.push(s); },
      him: { sockets: { head }, rig: { m: { hk: 1 } }, brim: { radius: .294, height: .15, tilt: .049 } },
    },
    mmo: { note(what: { text: string }) { messages.push(what.text); } },
    menu(page: (shut: () => void) => Page) { menu = page(() => { menu = null; }); },
    haul: { gives(pay: { coins: number }) { receipts.push(pay.coins); } },
    near(p: typeof hero.pos, r: number) { return Math.hypot(hero.pos.x - p.x, hero.pos.y - p.y, hero.pos.z - p.z) <= r; },
    offers(all: Offer[]) { offers = all; }, soon() {},
  };
  const o = zone as unknown as Zone;
  const { show, stop } = workshop(o, life);
  return {
    visit, life, hero, zone, o, scene, head, messages, sounds, receipts, show, stop,
    now: () => visit.city.clock.now,
    get first() { return offers[0]; },
    get job() { return life.read(RELAY); },
    go(place: keyof typeof stops, dx = 0) { hero.pos = { ...stops[place], x: stops[place].x + dx }; show(); },
    button(index = 0) {
      const row = menu!.rows().filter(row => 'act' in row)[index];
      if (!('act' in row)) throw new Error('No such action');
      return row.do;
    },
    tick(seconds: number) { visit.city.tick(seconds); show(); },
    sign() { this.go('bench'); this.first.press(); this.button()(); this.go('vent'); this.first.press(); },
  };
}

it('requires the signed key and feet on the mat, and closes stale menus on leaving', () => {
  const s = shift(new SaveShelf('red-door'));
  s.go('clasp'); expect(s.first).toBeUndefined();
  s.go('vent'); expect(s.first).toBeUndefined();
  s.go('bench'); s.first.press(); s.button(1)();
  expect(s.job).toBeUndefined();
  s.first.press(); const sign = s.button();
  s.go('latch'); sign(); expect(s.job).toBeUndefined();
  s.go('bench'); s.first.press(); s.button()();
  expect(s.job?.step).toBe('vent');
  s.go('vent'); const saved = s.first;
  s.hero.grounded = false; saved.press(); expect(s.job?.step).toBe('vent');
  s.hero.grounded = true; s.zone.calm = false; saved.press(); expect(s.job?.step).toBe('vent');
  s.zone.calm = true; s.stop(); saved.press(); expect(s.job?.step).toBe('vent');
});

it('whistles, corrects a bad stamp, reloads in flight, pays once and earns the clasp on the floor below', () => {
  const shelf = new SaveShelf('red-door'), morning = shift(shelf);
  morning.sign();
  expect(morning.sounds.at(-1)).toBe('firework_whistle');
  expect(morning.job?.where).toBe('east');
  morning.go('east');
  const wrong = morning.first;
  wrong.press();
  expect(morning.job?.step).toBe('stamp');
  expect(morning.messages.at(-1)).toContain('right');
  morning.go('east', .66);
  wrong.press(); expect(morning.job?.step).toBe('stamp');
  morning.first.press();
  expect(morning.job).toMatchObject({ step: 'receive', where: 'west', load: 'gloves' });
  morning.go('west');
  expect(morning.first.word).toBe('Watch the cable');
  morning.first.press(); expect(morning.receipts).toEqual([]);
  morning.tick(TRAVEL / 2);
  const halfway = position(morning.now(), morning.job);
  expect(halfway.x).toBeCloseTo((LINE.east + LINE.west) / 2);
  expect(halfway.y).toBeCloseTo(cableHeight(halfway.x));
  expect(halfway.drop).toBeLessThan(1);
  morning.visit.keep();
  const evening = shift(shelf);
  expect(position(evening.now(), evening.job)).toEqual(halfway);
  evening.go('west');
  const waiting = evening.first;
  evening.tick(TRAVEL / 2);
  waiting.press(); expect(evening.receipts).toHaveLength(0);
  const receive = evening.first;
  evening.go('top'); receive.press(); expect(evening.receipts).toHaveLength(0);
  evening.go('west'); evening.first.press(); receive.press();
  expect(evening.job).toMatchObject({ choice: 'gloves', paid: ['job'] });
  expect(evening.receipts).toHaveLength(1);
  expect(evening.receipts[0]).toBeGreaterThan(0);
  evening.go('clasp'); evening.first.press(); evening.button()();
  expect(evening.life.read(CLASP)?.choice).toBe('copper');
  expect(evening.receipts).toHaveLength(1);
  evening.visit.keep();
  const night = shift(shelf);
  night.go('clasp'); expect(night.first).toBeUndefined();
  expect(night.life.read(CLASP)?.result).toBe('won');
  expect(turn(night.life, relay, night.now())).toBeNull();
  const pin = new HatPin(night.o.game);
  expect(night.head.children).toHaveLength(1);
  expect(night.head.children[0].visible).toBe(true);
  expect(night.head.children[0].position.z).toBeLessThan(-.2);
  pin.stop();
  expect(night.head.children).toHaveLength(0);
  expect(night.scene.children).toHaveLength(0);
});

it('varies the pressure and cargo, going both ways and waiting off screen for return', () => {
  const s = shift(new SaveShelf('red-door'));
  for (let n = 1; n <= 4; n++) {
    s.sign();
    expect(s.job?.where).toBe(origin(n));
    s.go(origin(n), (reading(n) - 2) * .66);
    s.first.press();
    expect(s.job?.where).toBe(destination(n));
    const at = position(s.now(), s.job);
    s.go('foot'); s.tick(2000);
    const there = position(s.now(), s.job);
    expect(there.arrived).toBe(true);
    expect(Math.abs(at.x - there.x)).toBeGreaterThan(24);
    expect(there.drop).toBeCloseTo(2.11);
    expect(s.receipts).toHaveLength(n - 1);
    s.go(destination(n)); s.first.press();
    expect(s.job?.choice).toBe(n % 2 ? 'gloves' : 'tin');
    expect(s.receipts).toHaveLength(n);
    s.tick(relay.again!);
  }
});

it('moves the five actual shutter meshes, drum hand and packet from the same city clock', async () => {
  const s = shift(new SaveShelf('red-door')), v = new WatchView(s.o, s.life);
  try {
    await v.ready();
    const all = s.scene.children[0].children;
    const slats = all.filter(g => g.position.x === LOUVRES.x && g.position.z === LOUVRES.z);
    expect(slats).toHaveLength(5);
    expect(slats.every(g => g.visible && g.rotation.z < .1)).toBe(true);
    s.sign(); s.go('east', .66); v.draw(1);
    expect(slats.every(g => g.rotation.z > 1.36)).toBe(true);
    const hand = all.find(g => g.position.x === LINE.east)!;
    expect(hand.rotation.z).toBeCloseTo(-.96);
    const trolley = all.find(g => g.position.z === LINE.z)!;
    expect(trolley.position.x).toBeCloseTo(LINE.east - .79);
    s.first.press(); s.tick(6); v.draw(1);
    expect(trolley.position.x).toBeCloseTo(-201.3);
    expect(trolley.position.y).toBeCloseTo(LINE.y - LINE.sag);
    s.tick(6); s.go('west'); s.first.press(); v.draw(1);
    expect(trolley.position.x).toBeCloseTo(LINE.west + .79);
    expect(slats.every(g => g.rotation.z < .1)).toBe(true);
  } finally { v.stop(); }
  expect(s.scene.children).toHaveLength(0);
});
