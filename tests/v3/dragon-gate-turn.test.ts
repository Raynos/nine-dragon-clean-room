import { expect, test } from 'vitest';
import type { Zone } from '../../src/zone/open';
import { take, turn } from '../../src/zone/neighbourhood/work';
import { HEAD, PARADE, TORN, head, stops } from '../../src/zone/neighbourhood/dragon-gate/orders';
import { CROWN, LINTEL, gateAt, turnOf } from '../../src/zone/neighbourhood/dragon-gate/day';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';
import part from '../../src/zone/open/gate-day';

test('the hand cue, silhouette and actual crown cross the lintel at the same height on either tempo', () => {
  const time = (slow: boolean) => {
    let clear = 0;
    for (let n = 0; n < 180; n++) {
      const t = turnOf(n / 60, slow);
      expect(t.clear).toBe(t.lift + CROWN < LINTEL);
      if (t.clear) { clear++; expect(t.jaw).toBeGreaterThan(.45); }
    }
    return clear;
  };
  expect(time(false)).toBeGreaterThan(54);
  expect(time(true)).toBeLessThan(time(false));
  expect(turnOf(4.8, true).clear).toBe(true);
});

const run = () => {
  const visit = new SaveShelf().visit(), life = streetLife(visit), scene = {}, pos = { ...stops.bundle };
  let saves = 0, words = [] as { word: string; press(): void }[];
  const o = {
    visit, mmo: { note() {} }, game: { scene, hero: { pos, grounded: true }, sound() {} },
    calm: true, near: (p: typeof pos, r: number) => Math.hypot(pos.x - p.x, pos.y - p.y, pos.z - p.z) < r,
    offers: (w: typeof words) => { words = w; }, soon: () => { saves++; },
  } as unknown as Zone;
  const plugin = part.begin(o)!, day = gateAt(scene)!;
  const pass = (seconds: number) => { for (let i = 0; i < seconds * 30; i++) plugin.tick!(1 / 30); };
  return { pos, day, life, scene, plugin, pass, saves: () => saves, words: () => words };
};

test('an interrupted dance opens nothing. One completion and a real chase leave independent receipts', () => {
  const { day, life, pass, saves, scene, plugin } = run();
  pass(45);
  expect(life.read(PARADE)).toBeUndefined();
  day.afterDance(); day.afterDance();
  expect(life.read(PARADE)?.result).toBe('won');
  expect(life.read(TORN)).toBeUndefined();
  day.thiefAt({ x: -11, y: 250.03, z: 104 }); day.thiefAt(null);
  expect(life.read(TORN)?.result).toBe('won');
  expect(saves()).toBe(2);
  plugin.end!();
  expect(gateAt(scene)).toBeUndefined();
});

test('walking away rests the head. A failed turn retries, the real use button advances once, then goes away', () => {
  const { day, life, pos, pass, words, saves } = run();
  day.afterDance();
  take(life, head, turn(life, head, 0)!, 0, 0);
  pass(2);
  const p = day.carry.x, z = day.carry.z;
  Object.assign(pos, stops.market); pass(3);
  expect(day.carry.rest).toBe(true);
  expect([day.carry.x, day.carry.z]).toEqual([p, z]);
  Object.assign(pos, stops.pole); pass(16);
  expect(words()[0]?.word).toBe('Take the short pole');
  take(life, head, turn(life, head, 1)!, 0, 1);
  Object.assign(pos, stops.turn);
  for (let n = 0; n < 240 && !words()[0]?.word.includes('Turn'); n++) pass(1 / 30);
  expect(day.carry.clear).toBe(false);
  words()[0]!.press();
  expect(life.read(HEAD)?.step).toBe('turn');
  for (let n = 0; n < 120 && !day.carry.clear; n++) pass(1 / 30);
  const old = words()[0]!;
  old.press(); old.press(); pass(.2);
  expect(life.read(HEAD)?.step).toBe('keep');
  expect(saves()).toBe(2);
  expect(words()).toEqual([]);
});
