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

it('gives one answer a full turn after that same district banner and half-second fade', () => {
  const log = new Notices<string>();
  log.add('A school bell', .01, 'hum-street');
  expect(log.current(.1,3,true,'hum-street')).toBeNull();
  expect(log.current(2.99,5,true,'hum-street')).toBeNull();
  expect(log.current(3.02,5,false,'hum-street')).toBe('A school bell');
  expect(log.current(5.51,7,false,'hum-street')).toBe('A school bell');
  expect(log.current(5.53,8,false,'hum-street')).toBeNull();
  expect(log.entries).toEqual(['A school bell']);
});

it('a reply can never follow the hero into a fight or a new district, or reappear behind a later line', () => {
  for (const [when,calm,street] of [[1,0,'hum-street'],[1,3,'night-market'],[3.8,6,'hum-street']] as const) {
    const log = new Notices<string>();
    log.add('Pull here',0,'hum-street');
    expect(log.current(when,calm,true,street)).toBeNull();
    expect(log.current(when+.1,4,false,'hum-street')).toBeNull();
    expect(log.entries).toEqual(['Pull here']);
  }
  const log = new Notices<string>();
  log.add('Pull here',0,'hum-street'); log.add('Stop',.1,'hum-street');
  expect(log.current(.5,2,false,'hum-street')).toBe('Stop');
  log.remove('Stop'); expect(log.current(1,3,false,'hum-street')).toBeNull();
  log.add('Pull here',2,'hum-street'); log.add('A coin',2.1);
  expect(log.current(5,5,false,'hum-street')).toBeNull();
});
