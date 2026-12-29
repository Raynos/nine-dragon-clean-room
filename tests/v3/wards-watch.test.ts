import { expect, it } from 'vitest';
import { zone } from '../../src/districts/white-wards/zone';
import { switches } from '../../src/zone/neighbourhood/white-wards/breath';
import { carry } from '../../src/zone/neighbourhood/white-wards/chair';
import { foot, onSteps, stops } from '../../src/zone/neighbourhood/white-wards/places';
import { chair } from '../../src/zone/neighbourhood/white-wards/work';
import { take, turn } from '../../src/zone/neighbourhood/work';
import type { Zone } from '../../src/zone/open';
import { crossing } from '../../src/zone/open/wards';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

const id = 'white-wards.bridge';
function passage(shelf = new SaveShelf('after-mission-14')) {
  const visit = shelf.visit(), life = streetLife(visit), now = visit.city.clock.now;
  const passes = new Set(['other']), ears = new Set<(e: { type: string }) => void>();
  const hero = { pos: { ...stops.arch }, vel: { x: 0, y: 0, z: 0 }, st: 'move', grounded: true, facing: 0 };
  const game = { hero, scene: {} }, input = { press: '', isHeld: (k: string) => k === input.press, consume() {}, letGo() {} };
  const fight = { dens: { passes }, fighting: false, fighter: { act: null }, on(f: (e: { type: string }) => void) {
    ears.add(f); return () => ears.delete(f);
  } };
  const place = { visit, game, input, fight, played: false };
  const o = place as unknown as Zone, line = crossing(o);
  const sign = () => take(life, chair, turn(life, chair, now)!, 0, now);
  const check = (valid: boolean, seconds = .02) => {
    line.tick(seconds);
    expect([...passes]).toEqual(valid ? ['other', id] : ['other']);
    expect(ears.size).toBe(+valid);
  };
  return { o, place, visit, line, hero, sign, check, ears, passes };
}

it('leaves the guarded bridge and all its approaches outside the red line', () => {
  for (const b of [5, 6, 7]) for (const x of [-2, -.2, 1.8]) {
    for (const z of [-8, -1, 0, 1.5]) expect(onSteps(foot(b, x, z))).toBe(false);
  }
  expect(onSteps(stops.arch)).toBe(true);
  expect(onSteps(stops.reel)).toBe(true);
  expect(onSteps(stops.patient)).toBe(false);
  const watch = zone.camps.find(x => x.id === id)!;
  const { notices, by } = watch.walks!;
  // A player can also time the crossing while both guards are on the
  // porch. At the other end of their beat they cover the whole landing.
  for (const { at } of watch.bands[0]) for (const z of [1.7, 2.25, 3.3, 4]) {
    const p = foot(6, -.53, z);
    expect(Math.hypot(at.x - p.x, at.z - p.z)).toBeGreaterThan(notices);
    expect(Math.hypot(at.x + by.x - p.x, at.z + by.z - p.z)).toBeLessThan(notices);
  }
});

it('does nothing for a refusal or unlifted load, and cancellation gives the step back', () => {
  const { o, hero, line, sign, check } = passage();
  check(false);
  sign(); check(false);
  hero.pos = { ...stops.duplicate };
  const load = carry(o, 'duplicate', 'arch', () => {});
  line.start(); load.tick(.05);
  hero.pos = { ...stops.arch };
  check(true); check(true);
  load.stop(); line.stop(false);
  check(false);
  line.end();
});

it('ends the crossing on combat, any hit, leaving the steps, the campaign, expiry or unloading', () => {
  for (const event of ['attack', 'heavy', 'fire', 'anger', 'hit', 'hurt', 'step', 'mission', 'cut', 'time', 'unload']) {
    const { line, place, sign, ears, hero, passes, check } = passage();
    sign(); sign(); check(true);
    if (event === 'anger') place.fight.fighting = true;
    else if (event === 'step') hero.pos = foot(6, -.53, 1);
    else if (event === 'mission') place.played = true;
    else if (event === 'cut') switches(place.game.scene, new Set(['wards-eye']));
    else if (event === 'hit' || event === 'hurt') for (const f of ears) f({ type: event });
    else place.input.press = event;
    if (event !== 'unload') check(false, event === 'time' ? 30 : .02);
    line.end();
    expect(ears.size).toBe(0);
    expect([...passes]).toEqual(['other']);
  }
});

it('uses a saved working ticket only on the steps and ends on the last service hold', () => {
  const shelf = new SaveShelf('after-mission-14'), first = passage(shelf);
  for (let i = 0; i < 4; ++i) first.sign();
  first.check(true);
  expect(first.visit.keep()).toBe('kept');
  first.line.end();
  const back = passage(shelf);
  back.hero.pos = { ...stops.meter }; back.check(false);
  back.sign();
  back.hero.pos = { ...stops.reel }; back.check(true);
  back.sign(); back.check(false);
  back.passes.add(id);
  back.line.end();
  expect(back.passes.has(id)).toBe(true);
});
