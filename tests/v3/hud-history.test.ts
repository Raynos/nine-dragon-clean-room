// The old desktop log kept seven lines indefinitely. On touch they disappeared
// after nine seconds with no way to read them again.
import { expect, it } from 'vitest';
import { Notices } from '../../src/mmo/hud/quiet';

it('keeps rewards for the log while one fresh line has the street', () => {
  const log = new Notices<string>();
  log.add('Experience', 1);
  log.add('Coins', 1.2);
  expect(log.current(1.3, 4, false)).toBe('Coins');
  expect(log.current(3.69, 4, false)).toBe('Coins');
  expect(log.current(3.71, 4, false)).toBeNull();
  expect(log.current(120, 4, false)).toBeNull();
  expect(log.entries).toEqual(['Experience', 'Coins']);
});

it('leaves room for a tell, a district or a new level and never replays a stale stack', () => {
  const log = new Notices<string>();
  log.add('Boss reward', 0);
  expect(log.current(0, 0, false)).toBeNull();
  expect(log.current(1, 1, true)).toBeNull();
  expect(log.current(2, 2, true)).toBeNull();
  expect(log.current(3, 3, false)).toBeNull();
  expect(log.entries).toEqual(['Boss reward']);
});

it('moves the latest tally without duplicating it, and never brings back superseded advice', () => {
  const log = new Notices<string>();
  log.add('Guard', 0);
  log.add('Bought', 0.5);
  log.add('Guard', 1);
  expect(log.entries).toEqual(['Bought', 'Guard']);
  expect(log.current(3, 4, false)).toBe('Guard');
  log.remove('Guard');
  expect(log.current(3, 4, false)).toBeNull();
  expect(log.entries).toEqual(['Bought']);
});

it('bounds the session history even with the optional combat log on', () => {
  const log = new Notices<number>();
  for (let i = 0; i < 200; i++) log.add(i, i);
  expect(log.entries).toEqual(Array.from({ length: 32 }, (_, i) => i + 168));
  expect(log.current(200, 2, false)).toBe(199);
});
