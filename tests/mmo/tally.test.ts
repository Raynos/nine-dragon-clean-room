// What a stranger reads in the first hour: one line for men of one name, and one number for one goal, on the arrow as in the tracker.
import { expect, it } from 'vitest';
import { Mmo } from '../../src/mmo/state';
import { adds, others, tells, titled } from '../../src/mmo/hud/tally';

it('tells one man as before, and several in one line by their name', () => {
  expect(tells({ from: 'Baton guard', men: 1, xp: 20, coins: 3 })).toEqual({ who: 'Baton guard', xp: '+20 experience', coins: '+3 coins', first: false });
  expect(tells({ from: 'Baton guard', men: 7, xp: 140, coins: 21 })).toEqual({ who: 'Baton guard x7', xp: '+140 experience', coins: '+21 coins', first: true });
  expect(tells({ from: 'Baton guard', men: 2, xp: 40, coins: 0 }).coins).toBe('');
});
it('counts men, but a head only once, though he is paid for twice', () => {
  const guard = { from: 'Baton guard', men: 1, xp: 20, coins: 3 }, head = { from: 'Tsang', men: 1, xp: 84, coins: 20 }; adds(guard, 20, ['Tsang']); adds(head, 168, ['Tsang']);
  expect(guard).toMatchObject({ men: 2, xp: 40 }); expect(head).toMatchObject({ men: 1, xp: 252 });
});
it('tells the whole way on foot, in tens when it is far, and straight there without a way', () => {
  const mmo = new Mmo(), goal = { x: 30, y: 0, z: 0 }, him = { x: 0, y: 0, z: 0 }, at = { x: 5, y: 0, z: 5 }; expect(mmo.metres(goal, him)).toBe(30);
  mmo.roads = [{ goal, at, long: 41.6 }]; expect(mmo.metres(goal, him)).toBe(42); mmo.roads = [{ goal, at, long: 1853 }]; expect(mmo.metres(goal, him)).toBe(1850); expect(mmo.metres({ x: 0, y: 0, z: 12 }, him)).toBe(12);
});
it('calls a mission a mission, a side story a story, and only a job from the board a contract', () => {
  expect(titled({ what: 'done', of: 'mission' })).toBe('Mission done'); expect(titled({ what: 'done', of: 'story' })).toBe('Story done'); expect(titled({ what: 'rests', of: 'story' })).toBe('Goes on later');
  expect(titled({ what: 'new' })).toBe('New contract'); expect(titled({ what: 'failed' })).toBe('Contract failed');
});
it('says under a side story that is over or rests how many others he could begin, and nothing under anything else', () => {
  const at = { x: 0, y: 0, z: 0 }, all = [{ kind: 'side', state: 'new', at }, { kind: 'side', state: 'new', at }, { kind: 'side', state: 'later', at }, { kind: 'side', state: 'new' }, { kind: 'main', state: 'new', at }];
  expect(others({ what: 'rests', of: 'story' }, all, 'J'), 'also one of which nobody knows yet where it begins').toBe('3 more stories in the log: J'); expect(others({ what: 'done', of: 'story' }, all.slice(2), '')).toBe('1 more story in the log');
  expect(others({ what: 'done', of: 'story' }, all, 'J', { name: 'The Odds', far: 90 })).toBe('Next: The Odds, 90 m. Main quest: J'); expect(others({ what: 'done', of: 'story' }, all, '', { name: 'The Odds', far: 90 })).toBe('Next: The Odds, 90 m. Main quest in the log'); expect(others({ what: 'done', of: 'mission' }, all, 'J', { name: 'The Odds', far: 90 })).toBeNull(); expect(others({ what: 'done', of: 'story' }, [], 'J')).toBeNull();
  for (const n of [{ what: 'new', of: 'story' }, { what: 'done', of: 'mission' }, { what: 'done' }]) expect(others(n, all, 'J')).toBeNull();
});
