import { expect, test } from 'vitest';
import { BEFORE_WORLD, NOW, STAY, STOOD, WORLD, prepareWorld, readHeard, readStood, restoreWorld, wipe } from '../../pages/one/pause';
import { settle } from '../../src/zone/city/district';
import { spot } from '../../src/zone/city/marks';
import { SaveShelf } from './saves/shelf';

const hero = 'both-hands.hero.1', mine = 'both-hands.mine.1', city = 'both-hands.city.1';

for (const name of ['old-stair', 'old-room']) test(name + ' returns to the same district with a recoverable original and both choices still present', () => {
  const box = new SaveShelf(name), original = Object.fromEntries(box.entries);
  expect(prepareWorld(box)).toBe('kept');
  expect(box.getItem(WORLD)).toBe(NOW);
  expect(box.getItem(STAY)).toBe('city');
  expect(box.getItem(hero)).toBe(original[hero]); expect(box.getItem(mine)).toBe(original[mine]);
  const backup = box.getItem(BEFORE_WORLD);
  expect(JSON.parse(backup!)).toEqual(original);
  const v = box.visit();
  if (name === 'old-stair') {
    expect(box.getItem('spot')).toBe('red-door/stair');
    settle(id => v.quests.done(id));
    expect(spot('red-door/stair')?.at.y).toBeGreaterThan(185);
    expect(box.getItem(STOOD)).toBeNull();
    expect(v.quests.chose('m6', 'cart')).toBe('cut');
    expect(v.quests.chose('m6', 'stair')).toBe('blocked');
    expect(v.earner.person.coins).toBe(995);
    expect(v.quests.step('m7')?.id).toBe('lift');
  } else {
    expect(readStood(box)).toMatchObject({ place: 'city', at: v.spot.at });
    expect(v.spot.at.y).toBeCloseTo(237.13);
    expect(v.won.finds).toHaveLength(6); expect(v.earner.person.coins).toBe(28);
  }
  v.keep(); expect(prepareWorld(box)).toBe('kept'); expect(box.getItem(BEFORE_WORLD)).toBe(backup);
  // Simulate loss of both generations. Restore only when no playable save remains.
  expect(restoreWorld(box)).toBe(false);
  for (const k of [hero, mine, hero + '.was', mine + '.was']) box.removeItem(k);
  expect(restoreWorld(box)).toBe(true);
  for (const [k, value] of Object.entries(original)) expect(box.getItem(k)).toBe(value);
  expect(prepareWorld(box)).toBe('kept');
  expect(box.visit().earner.person.coins).toBe(v.earner.person.coins);
  wipe(box); expect(box.entries.size).toBe(0);
});

test('a partial conversion of an old stair always restarts from the same raw archive', () => {
  for (let count = 0; count <= 4; ++count) {
    const box = new SaveShelf('old-stair'), original = Object.fromEntries(box.entries);
    box.writesLeft = count;
    const result = prepareWorld(box);
    if (count < 4) { expect(result).toBe('full'); expect(box.getItem(WORLD)).toBeNull(); }
    if (count === 0) expect(Object.fromEntries(box.entries)).toEqual(original);
    for (const key of [hero, mine, city]) expect(box.getItem(key)).toBe(original[key]);
    box.writesLeft = Infinity;
    expect(prepareWorld(box)).toBe('kept');
    expect(box.getItem('spot')).toBe('red-door/stair');
    expect(JSON.parse(box.getItem(BEFORE_WORLD)!)).toEqual(original);
    expect(box.visit().earner.person.coins).toBe(995);
  }
});

test('new and already current players do not get a cold archive or a forced trip', () => {
  for (const fixture of ['new-player', 'red-door', 'all-over']) {
    const box = new SaveShelf(fixture), original = new Map(box.entries);
    expect(prepareWorld(box)).toBe('kept');
    expect(box.getItem(BEFORE_WORLD)).toBeNull();
    for (const [k, value] of original) expect(box.getItem(k)).toBe(value);
  }
});

test('a save from a future game or a damaged archive cannot be overwritten by a conversion', () => {
  for (const key of [hero, mine + '.was', city, WORLD]) {
    const box = new SaveShelf('old-stair');
    box.setItem(key, key === WORLD ? '45' : '{"v":45,"later":true}');
    const original = new Map(box.entries);
    expect(prepareWorld(box)).toBe('newer'); expect(restoreWorld(box)).toBe(false);
    expect(box.entries).toEqual(original);
  }
  const damaged = new SaveShelf('old-stair'); damaged.setItem(BEFORE_WORLD, '{');
  expect(prepareWorld(damaged)).toBe('damaged'); expect(restoreWorld(damaged)).toBe(false);
  expect(damaged.getItem(BEFORE_WORLD)).toBe('{');
  expect(damaged.visit().earner.person.coins).toBe(995);
});

test('damaged orientation and spoken-line lists cannot strand a readable hero at the loading screen', () => {
  const box = new SaveShelf('red-door');
  box.setItem(STOOD, '{"place":"city","at":true}'); box.setItem('heard', '{"m1":["news",7],"m2":2}');
  expect(readStood(box)).toBeNull(); expect(readHeard(box)).toEqual({ m1: ['news'] });
  box.setItem('heard', '{'); expect(readHeard(box)).toEqual({});
});
