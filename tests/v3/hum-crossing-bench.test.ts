import { expect, test } from 'vitest';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { shapes } from '../../src/districts/coil-steps/shapes';
import { install, Shaft, shaftOf, work, X } from '../../src/districts/coil-steps/where';
import { GridNav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { M } from '../../src/metrics';
import { Mmo } from '../../src/mmo/state';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import bench, { Turns } from '../../src/zone/open/coil-steps';
import { Ring } from '../combat/ring';
import { SaveShelf } from './saves/shelf';

async function landing() {
  const { ground: { solids } } = shapes({ phone: true });
  const at = { ...work, y: work.y + .06 };
  const place = new Place(await Physics.create(), { solids, anchors: [], labels: [], updrafts: [], spawn: at });
  const nav = new GridNav(place.phys, { min: { x: 60, y: 143, z: -122 }, max: { x: 66, y: 146, z: -117 } });
  const hero = new Carrier(place, at);
  const r = new Ring(new Fight({ level: 1, seed: 34, place, hero, nav }));
  const { fight } = r;
  r.run(.15);
  const visit = new SaveShelf().visit(), haul = new Haul(visit, visit.quests.book.get('m1')!);
  haul.free = true;
  haul.joins(fight);
  const shaft = new Shaft(), retire = install(hero, shaft);
  const sounds: string[] = [];
  const base = {
    place: 'coil-steps', visit, mmo: new Mmo(), fight, haul, clock: visit.city.clock,
    game: { hero, fight, cam: { ...r.look, cut() {} }, marks: {}, hand: r.hand,
      sound: (name: string) => sounds.push(name) },
  } as unknown as Base;
  const open = await Open.begin(base, [bench]);
  function tick(n = 1) {
    for (let i = 0; i < n; i++) { r.tick(); open.tick(M.tick); shaft.show(M.tick); }
  }
  function press(word = 'Wind a fan coil') {
    const hint = open.playing.use?.();
    expect(hint?.word).toBe(word);
    hint!.press();
  }
  function close() { retire(); open.end(); haul.ends(); fight.phys.world.free(); }
  tick();
  expect(hero.grounded).toBe(true);
  return { hero, shaft, retire, tick, press, open, r, visit, sounds, fight, close };
}

test('one pin per revolution, with a slower turn after an early pin', () => {
  const shaft = new Shaft(), play = new Turns(shaft);
  play.tick(.57);
  expect(play.pin()).toBe('miss');
  const before = shaft.turns;
  play.tick(.4);
  expect(shaft.turns - before).toBeCloseTo(.4 / 2.35);
  expect(play.pin()).toBeNull();
  expect(play.caught).toBe(0);
  for (let i = 1; i <= 3; i++) {
    for (let j = 0; j < 180 && !play.ready; j++) play.tick(M.tick);
    expect(play.ready).toBe(true);
    expect(play.pin()).toBe('caught');
    expect(play.pin()).toBeNull();
    expect(play.caught).toBe(i);
  }
  expect(play.done).toBe(true);
  expect(shaft.fitted).toBe(1);
});

test('walking past, winding twice, and leaving the bench keep the player free and give no payout', async () => {
  const { visit, open, hero, r, tick, press, fight, sounds, shaft, close } = await landing();
  try {
    const heard = fight.heard, hp = fight.fighter.hp;
    const wallet = () => [visit.earner.total, visit.earner.person.coins, JSON.stringify(visit.gear)];
    const before = wallet();
    tick(45);
    expect(open.calm).toBe(true);
    expect(shaft.fitted).toBe(0);
    expect(shaft.fan).toBe(0);
    for (const fitted of [1, 2]) {
      press();
      expect(shaft.running).toBe(true);
      expect(open.playing.hands).toBe('all');
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 180 && open.playing.use?.()?.word !== 'Pin now'; i++) tick();
        expect(open.playing.count).toContain(j + '/3');
        press('Pin now');
        tick();
      }
      expect(open.calm).toBe(true);
      expect(shaft.fitted).toBe(fitted);
      expect(shaft.running).toBe(false);
      const fan = shaft.fan;
      tick(12);
      expect(fan).not.toBe(shaft.fan);
    }
    expect(sounds.filter(s => s === 'lever')).toHaveLength(6);
    press();
    r.hand.move.x = -1;
    tick(27);
    r.hand.move.x = 0;
    expect(hero.pos.x).toBeLessThan(work.x - 1.44);
    expect(open.calm).toBe(true);
    expect(shaft.running).toBe(false);
    expect(shaft.fitted).toBe(2);
    expect(fight.fighter.hp).toBe(hp);
    expect(fight.heard).toBe(heard);
    expect(wallet()).toEqual(before);
    expect(open.broke).toBe(0);
  } finally { close(); }
});

test('cancel, timeout and overlapping loads all release the old shaft and any stale input', async () => {
  const { hero, shaft, retire, tick, press, open, close } = await landing();
  try {
    press(); open.skip(); tick();
    expect(shaft.running).toBe(false);
    press(); tick(Math.ceil(16.1 / M.tick));
    expect(open.calm).toBe(true);
    expect(shaft.running).toBe(false);
    press();
    const pending = open.playing.use!()!;
    const fresh = new Shaft(), remove = install(hero, fresh);
    retire();
    expect(shaftOf(hero)).toBe(fresh);
    pending.press(); tick();
    expect(shaft.running).toBe(false);
    expect(open.calm).toBe(true);
    expect(fresh.fitted).toBe(0);
    press();
    expect(fresh.running).toBe(true);
    open.end();
    expect(fresh.running).toBe(false);
    remove();
    expect(shaftOf(hero)).toBeUndefined();
    expect(open.broke).toBe(0);
  } finally { close(); }
});

test('the centre lane stays free of work prompts and an old invitation cannot start from there', async () => {
  const { hero, r, open, shaft, tick, close } = await landing();
  try {
    const offer = open.playing.use!()!;
    expect(offer.word).toBe('Wind a fan coil');
    r.hand.move.x = -1;
    for (let i = 0; i < 48 && hero.pos.x > X; i++) tick();
    r.hand.move.x = 0;
    expect(Math.abs(hero.pos.x - X)).toBeLessThan(.18);
    expect(open.playing.use?.()).toBeNull();
    offer.press();
    expect(open.calm).toBe(true);
    expect(shaft.running).toBe(false);
    expect(open.broke).toBe(0);
  } finally { close(); }
});
