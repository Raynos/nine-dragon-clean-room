import { expect, test } from 'vitest';
import { Fight } from '../../src/combat/fight';
import { zone } from '../../src/districts/four-towers/zone';
import { GridNav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import type { Offer, Zone } from '../../src/zone/open';
import type { Playing } from '../../pages/one/types';
import { carry, greeting, held, nod } from '../../src/zone/neighbourhood/four-towers/hands';
import { lesson, treads } from '../../src/zone/neighbourhood/four-towers/descent';
import { MINUTE, minute } from '../../src/zone/neighbourhood/four-towers/minute';
import { GUARD, hasPass, kitchenPass, onStrip, STRIP } from '../../src/zone/neighbourhood/four-towers/pass';
import { flash, gap, leg, Load, towards } from '../../src/zone/neighbourhood/four-towers/route';
import { stops } from '../../src/zone/neighbourhood/four-towers/stops';
import { glass, GLASS } from '../../src/zone/neighbourhood/four-towers/secrets';
import { workshop } from '../../src/zone/neighbourhood/four-towers/workshop';
import { take, turn } from '../../src/zone/neighbourhood/work';
import { camp } from '../../src/zone/street-camps';
import { streetLife } from '../../src/zone/street-life';
import { rig } from '../bot';
import { Ring } from '../combat/ring';
import { SaveShelf } from './saves/shelf';

const house = zone.camps.find(c => c.id === GUARD)!;

async function sentry() {
  const place = await rig([{ x: 133, y: 329.6, z: -169, hy: .5, hx: 18, hz: 18 }]);
  const nav = new GridNav(place.phys, { min: { x: 123, y: 328, z: -182 }, max: { x: 143, y: 335, z: -156 } });
  const hero = new Carrier(place, { x: 130.56, y: 330.15, z: -161.5 });
  const r = new Ring(new Fight({ place, level: 7, nav, hero, seed: 382 }));
  const { fight } = r, { dens } = fight;
  const previous = (s: string) => s === 'other';
  dens.holds = previous;
  dens.add(camp({ ...house, street: true, foes: house.bands[0]! }));
  r.run(.4);
  const o = { fight, game: { hero }, input: r.hand } as unknown as Zone;
  const shelf = new SaveShelf(), v = shelf.visit(), life = streetLife(v);
  life.start(MINUTE, { occurrence: 1, step: 'road' });
  const pass = kitchenPass(o, life);
  expect(hasPass(life)).toBe(false);
  hero.pos.z = -163.8;
  pass.tick();
  expect(dens.holds).toBe(previous);
  take(life, minute, turn(life, minute, 0)!, 0, 0);
  expect(hasPass(life)).toBe(true);
  pass.tick();
  expect(dens.holds?.(GUARD)).toBe(true);
  expect(dens.holds?.('other')).toBe(true);
  expect(dens.holds?.('four-towers.blades')).toBe(false);
  expect(dens.holds?.('four-towers.round')).toBe(false);
  for (const z of [-165, -166.5, -168, -170, -173, -174.5, -172.5]) {
    hero.pos.z = z;
    pass.tick(); r.run(.3);
    expect(fight.foes).toHaveLength(3);
    expect(fight.fighting).toBe(false);
  }
  return { hero, r, pass, dens, previous, o, shelf, v };
}

test('the brass strip fits only one lane. Reopen on the stair, cross again and step off', async () => {
  expect(STRIP.east - STRIP.west).toBeCloseTo(1.82);
  expect(STRIP.south - STRIP.north).toBeCloseTo(15.85);
  const { o, hero, pass, previous, dens, v, shelf, r } = await sentry();
  pass.end();
  expect(dens.holds).toBe(previous);
  v.keep();
  const loaded = streetLife(shelf.copy().visit());
  const next = kitchenPass(o, loaded);
  next.tick(); r.run(.4);
  expect(r.fight.fighting).toBe(false);
  loaded.finish(MINUTE, 1, { result: 'won', choice: 'pad' });
  next.tick();
  expect(dens.holds?.(GUARD)).toBe(true);
  expect(onStrip({ ...hero.pos, y: 334 })).toBe(false);
  hero.pos.x = 131.74;
  next.tick(); r.run(.2);
  expect(dens.holds).toBe(previous);
  expect(r.fight.fighting).toBe(true);
  hero.pos.x = 130.56;
  next.tick();
  expect(dens.holds?.(GUARD)).toBe(false);
  const replacement = () => false;
  dens.holds = replacement;
  next.end();
  expect(dens.holds).toBe(replacement);
});

test.each(['attack', 'fire', 'heavy'] as const)('a %s breaks the truce and the badge cannot stop a fight', async button => {
  const { r, pass, dens, previous } = await sentry();
  r.hand.press(button);
  pass.tick(); r.run(.25);
  r.hand.release(button);
  expect(r.fight.fighting).toBe(true);
  expect(dens.holds?.(GUARD)).toBe(false);
  pass.end();
  expect(dens.holds).toBe(previous);
});

test('even a released strike that connects in the lane calls for help', async () => {
  const { pass, dens, r } = await sentry();
  dens.alarm(r.fight.foes[0]!);
  expect(dens.holds?.(GUARD)).toBe(false);
  r.run(.3);
  expect(r.fight.foes.every(f => f.awake)).toBe(true);
  pass.end();
});

function hands() {
  const visit = new SaveShelf().visit(), life = streetLife(visit);
  take(life, minute, turn(life, minute, 0)!, 0, 0);
  const trip = leg(turn(life, minute, 0)!)!;
  const hero = { grounded: true, st: 'move', facing: -Math.PI / 2, pos: { ...stops.hatch }, soft: '', vel: { x: 0, y: 0, z: 0 } };
  const fight = { fighting: false };
  let pressing = false, completed = 0;
  const input = { isHeld: () => pressing, consume() {}, letGo: () => { pressing = false; } };
  const o = { visit, input, fight, game: { hero, cam: { yaw: 0 }, sound() {} } } as unknown as Zone;
  const load = new Load(trip, 1, false);
  const p = carry(o, load, () => { completed++; });
  const run = (n: number) => {
    for (let i = 0; i < n; i++) if (p.tick(.05) === 'done') return true;
    return false;
  };
  return { hero, p, o, trip, load, run, fight, visit, press: (on = true) => { pressing = on; }, count: () => completed };
}

test('a real handoff needs the door, a steady tray and a fresh hold. The starting key cannot carry on', () => {
  const { p, hero, visit, run, count, press, trip, load } = hands();
  press();
  expect(run(6)).toBe(false);
  expect(held(visit)).toBe(load);
  expect(hero.soft).toBe('soft');
  expect(p.body?.(0)?.contact?.left).toBeDefined();
  hero.pos = { ...stops.gate };
  expect(run(15)).toBe(false);
  expect(load.reaches(hero.pos)).toBe(false);
  for (const q of trip.route.slice(0, -1)) {
    hero.pos = { ...q.at };
    run(1);
  }
  hero.pos = { ...stops.gate };
  expect(run(11)).toBe(false);
  press(false); run(1); press();
  hero.vel.x = 2;
  expect(run(11)).toBe(false);
  hero.vel.x = 0;
  expect(run(13)).toBe(true);
  p.stop();
  expect(held(visit)).toBeUndefined();
  expect(hero.soft).toBe('');
  expect(count()).toBe(1);
});

test.each(['pause', 'fall', 'fight', 'detour'])('a %s sets the tray back. No new ticket or lingering movement change', reason => {
  const { p, hero, visit, run, count, press, fight } = hands();
  run(6);
  if (reason === 'pause') press();
  if (reason === 'fall') hero.grounded = false;
  if (reason === 'fight') fight.fighting = true;
  if (reason === 'detour') hero.pos.x = 147.2; // Well before the hired blades at the end of the lane.
  expect(run(19)).toBe(true);
  p.stop();
  expect(held(visit)).toBeUndefined();
  expect(hero.soft).toBe('');
  expect(count()).toBe(0);
  expect(streetLife(visit).read(MINUTE)?.step).toBe('door');
});

test('a reflected glint costs a pause, less with padding. The shutter and cart use one clock', () => {
  const pin = stops.south, vel = { x: -1.5, y: 0, z: 0 };
  const roll = (pad: boolean) => new Load({ from: 'near', to: 'south', load: 'cart', route: [
    { at: pin, name: 'mirror', mirror: true }, { at: stops.south, name: 'stop' },
  ] }, 1, pad);
  const slow = roll(false), fast = roll(true);
  expect(flash(0, 1)).toBe(true);
  expect(flash(2, 1)).toBe(false);
  for (const q of [slow, fast]) {
    q.move(.1, pin, vel, 0, 0);
    expect(q.seen).toBe(true);
    expect(q.passed).toBe(0);
    q.move(.75, pin, { ...vel, x: 0 }, 0, 2);
  }
  expect(fast.passed).toBe(1);
  expect(slow.passed).toBe(0);
  slow.move(1, pin, { ...vel, x: 0 }, 0, 2.5);
  expect(slow.passed).toBe(1);
  expect(towards(stops.hatch, 0, stops.gate)).toMatch(/^←/);
  expect(towards(stops.hatch, Math.PI / 2, stops.gate)).toMatch(/^↑/);
});

test('a silent nod gives control back without input in one and a quarter seconds', () => {
  const { o } = hands(), p = nod(o);
  expect(p.hands).toBe('none');
  expect(p.tick(.62)).toBe('on');
  expect(greeting(o.visit)).toBeCloseTo(.62);
  expect(p.body?.(0)?.action).toMatchObject({ name: 'nod' });
  expect(p.tick(.62)).toBe('on');
  expect(p.tick(.01)).toBe('done');
  p.stop();
  expect(greeting(o.visit)).toBeUndefined();
});

function panel() {
  const shelf = new SaveShelf(), visit = shelf.visit(), life = streetLife(visit);
  let enabled = true, plays = 0, saves = 0, updates = 0;
  const words: string[] = [];
  const hero = { pos: { ...stops.pane }, vel: { x: 0, z: 0 }, grounded: true };
  const current: { list: readonly Offer[]; play?: { p: Playing; after: (how: 'done' | 'lost') => void } } = { list: [] };
  const o = {
    get calm() { return !current.play; },
    game: { hero, sound() {} }, visit, fight: { dens: { holds: null }, fighter: {} },
    input: { letGo() {}, isHeld: () => false },
    mmo: { note: (q: { text: string }) => words.push(q.text) },
    near: (v: typeof hero.pos, r: number) => gap(v, hero.pos) <= r,
    offers: (list: readonly Offer[]) => { current.list = list; updates++; },
    plays: (p: Playing, after: (how: 'done' | 'lost') => void) => { plays++; current.play = { p, after }; return true; },
    soon: () => { saves++; visit.keep(); },
  } as unknown as Zone;
  const shop = workshop(o, life, () => enabled);
  const check = () => { shop.tick!(1); return current.list[0]; };
  const run = (lost = false) => {
    const { p, after } = current.play!;
    expect(p.tick(.41)).toBe('on');
    expect(check()).toBeUndefined();
    if (!lost) expect(p.tick(.86)).toBe('done');
    p.stop(); delete current.play; after(lost ? 'lost' : 'done');
    expect(greeting(visit)).toBeUndefined();
  };
  return {
    life, shelf, visit, hero, words, shop, check, run, current,
    counts: () => ({ plays, saves, updates }), enable: (on: boolean) => { enabled = on; },
  };
}

test('finding the original bag first gives a clue. Only matching the three clips and completing the nod reply counts', () => {
  const n = panel(), before = n.visit.earner.person.coins;
  expect(n.check()).toBeUndefined();
  n.visit.won.finds.push('four-towers.last-glass');
  const first = n.check()!;
  expect(first.word).toBe('Look into the pane');
  for (let i = 0; i < 120; ++i) expect(n.check()).toBe(first);
  expect(n.counts()).toEqual({ plays: 0, saves: 0, updates: 1 });
  first.press(); first.press();
  n.run();
  expect(n.counts().plays).toBe(1);
  expect(n.words.at(-1)).toContain('Mill Roofs');
  expect(n.life.read(GLASS)).toBeUndefined();
  for (const step of ['snag', 'one', 'two', 'three']) {
    const t = turn(n.life, glass, 0)!;
    expect(t.step).toBe(step);
    expect(take(n.life, glass, t, 0, 0)?.changed).toBe(true);
  }
  const final = n.check()!;
  expect(final.word).toBe('Return the silent nod');
  first.press();
  expect(n.current.play).toBeUndefined();
  n.hero.grounded = false; final.press();
  expect(n.current.play).toBeUndefined();
  n.hero.grounded = true;
  final.press(); n.run(true);
  expect(n.life.read(GLASS)?.result).toBeUndefined();
  n.check()!.press(); n.run();
  const last = streetLife(n.shelf.copy().visit()).read(GLASS);
  expect(last).toMatchObject({ choice: 'nod', result: 'won', paid: [] });
  expect(n.check()?.word).toBe('Greet the staff again');
  n.check()!.press(); n.run();
  expect(n.visit.earner.person.coins).toBe(before);
  expect(n.counts().saves).toBe(1);
  n.shop.end?.();
  expect(n.current.list).toEqual([]);
});

test('no gesture skips a story lock, missing find, departed hero or retired workshop', () => {
  const n = panel();
  n.life.start(GLASS, { step: 'nod', occurrence: 1 });
  expect(n.check()).toBeUndefined();
  n.visit.won.finds.push('four-towers.last-glass');
  const button = n.check()!;
  n.enable(false);
  button.press();
  expect(n.check()).toBeUndefined();
  n.enable(true);
  n.check()!.press();
  n.hero.pos = { ...stops.supper }; n.run();
  expect(n.life.read(GLASS)?.result).toBeUndefined();
  n.hero.pos = { ...stops.pane };
  const late = n.check()!;
  n.shop.end?.(); late.press();
  expect(n.current.play).toBeUndefined();
  expect(n.counts().saves).toBe(0);
});

test('Yau teaches the actual descent only after the padded wheels. The player can miss a step, turn back or walk out', () => {
  const n = panel();
  n.hero.pos = { ...stops.return };
  n.life.start(MINUTE, { step: 'brake', occurrence: 1 });
  expect(n.check()).toBeUndefined();
  n.life.finish(MINUTE, 1, { result: 'won', choice: 'pad' });
  expect(n.check()?.word).toContain('stair lesson');
  n.check()!.press();
  const walk = lesson(n.visit)!;
  expect(walk.next).toBe(0);
  n.hero.pos = { ...treads[1]! };
  n.check();
  expect(n.words.at(-1)).toContain('Go back');
  n.hero.pos = { ...treads[0]! };
  n.hero.vel.z = 1;
  n.check();
  expect(walk.next).toBe(0);
  n.hero.vel.z = 0;
  for (const [i, point] of treads.entries()) {
    n.hero.pos = { ...point };
    n.shop.tick!(.11);
    expect(walk.next).toBe(i);
    n.shop.tick!(.12);
    expect(walk.next).toBe(i + 1);
  }
  expect(lesson(n.visit)).toBeUndefined();
  expect(n.words.at(-1)).toContain('Four rests');
  n.hero.pos = { ...stops.return };
  n.check()!.press();
  n.hero.pos = { ...stops.supper }; n.check();
  expect(lesson(n.visit)).toBeUndefined();
  n.hero.pos = { ...stops.return };
  n.check()!.press(); n.shop.end?.();
  expect(lesson(n.visit)).toBeUndefined();
  expect(n.counts().plays).toBe(0);
  expect(n.counts().saves).toBe(0);
});
