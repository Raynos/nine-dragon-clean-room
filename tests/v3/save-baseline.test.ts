import { expect, test } from 'vitest';
import { older } from '../../pages/one/pause';
import { DAY } from '../../src/zone/clock';
import events from '../../src/zone/parts/events';
import moves from '../../src/zone/parts/moves';
import rooms from '../../src/zone/parts/rooms';
import type { Visit } from '../../src/zone/visit';
import { SaveShelf } from './saves/shelf';

const historyOf = (v: Visit) => ({
  quests: v.quests.save, won: v.won, gear: v.gear, spot: v.spot, person: v.earner.person,
  moves: v.file.hero.get(moves), rooms: v.file.hero.get(rooms), events: v.file.mine.get(events),
  time: v.city.clock.now, seed: v.city.clock.seed, hour: v.hour,
});

test('a new save opens at dusk with no borrowed quest, choice or incident', () => {
  const s = new SaveShelf('new-player'), v = s.visit();
  expect(v.file.isNew).toBe(true);
  expect([DAY, v.hour, v.city.clock.now, v.earner.person.coins]).toEqual([2880, 18.5, 0, 25]);
  expect(v.quests.save.over).toEqual([]);
  expect(v.quests.save.chose).toEqual({});
  expect(v.file.mine.get(events).been).toEqual({});
  v.city.tick(120); expect(v.keep()).toBe('kept');
  expect(s.visit().hour).toBeCloseTo(19.5);
});

for (const [name, level, coins, completed] of [
  ['night-market', 2, 110, 1], ['square', 3, 221, 2], ['after-mission-2', 3, 833, 2],
  ['red-door', 6, 833, 5], ['after-mission-6', 7, 995, 6], ['after-mission-14', 15, 2820, 14],
  ['all-over', 20, 2710, 20], ['old-room', 1, 28, 0], ['old-stair', 7, 995, 6],
] as const) {
  test(name + ' retains the same hero and story over two complete returns', () => {
    const s = new SaveShelf(name), v = s.visit();
    expect(older(s)).toBe(name.startsWith('old-'));
    expect(v.file.isNew).toBe(false);
    expect([v.earner.person.level, v.earner.person.coins]).toEqual([level, coins]);
    for (let i = 1; i <= 20; ++i) expect(v.quests.done('m' + i)).toBe(i <= completed);
    if (name === 'old-room') {
      expect(v.won.finds).toHaveLength(6);
      expect(v.gear.worn.boots?.base).toBe('step-boots');
      expect(v.city.clock.seed).toBe(453506040);
    }
    if (name === 'old-stair') {
      expect(v.quests.chose('m6', 'cart')).toBe('cut');
      expect(v.quests.chose('m6', 'stair')).toBe('blocked');
      expect(v.quests.save.carry).toContain('kang-umbrella');
      expect(v.quests.step('m7')?.id).toBe('lift');
    }
    if (name === 'all-over') expect(v.quests.chose('m20', 'zhen')).toBe('cut');
    const expected = historyOf(v);
    for (let i = 0; i < 2; ++i) {
      expect(s.visit().keep()).toBe('kept');
      expect(historyOf(s.visit())).toEqual(expected);
    }
  });
}

test('leaving a room retains one collection and returns to the door facing in, even after its dressing changes', () => {
  const s = new SaveShelf('red-door'), v = s.visit();
  const exit = { at: { ...v.spot.at }, facing: 1.1 };
  v.file.hero.get(rooms).took.push('red-door/letter.box');
  v.goesIn(exit);
  expect(v.keep()).toBe('kept');
  const back = s.visit();
  expect(back.spot.at).toEqual(exit.at); expect(back.spot.facing).toBeCloseTo(exit.facing + Math.PI);
  expect(back.file.hero.get(rooms).took).toEqual(['red-door/letter.box']);
  expect(back.quests.on('m6')).toBe(true);
});
