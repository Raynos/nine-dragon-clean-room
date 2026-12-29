import { expect, test } from 'vitest';
import hours from '../../story/city-hours.json';
import { chute, closed, foldOf, linesUp, notch, opened, opening, period, pinFits, shift, swing, taken } from '../../src/zone/neighbourhood/new-tower/fitter';

test('the work belongs outside until the door folds back and leaves the whole approach to Tai', () => {
  const done = new Set<string>(), on = new Set<string>();
  let studio = false;
  const q = { on: (k: string) => on.has(k), done: (k: string) => done.has(k),
    past: (k: string, s: string) => k === hours.lastDay && s === 'studio' && studio };
  expect(taken(q)).toBe(false);
  expect(opened(q)).toBe(false);
  on.add(hours.quiet);
  expect(taken(q)).toBe(true);
  on.clear(); done.add(hours.quiet);
  expect(opened(q)).toBe(true);
  studio = true;
  expect(taken(q)).toBe(true);
  expect(opened(q)).toBe(false);
  on.add('the-other-uncle');
  expect(taken(q)).toBe(true);
  on.clear(); done.add('the-other-uncle');
  expect(taken(q)).toBe(true);
  studio = false;
  done.add(hours.lastDay);
  expect(taken(q)).toBe(true);
  done.add(hours.bothHands);
  expect(opened(q)).toBe(true);
});

test('the fitter stops at nine, even on the return stroke, then stacks the work until six', () => {
  expect([5, 6, 12, 20, 21, 22].map(shift)).toEqual(['away', 'early', 'day', 'late', 'nine', 'away']);
  expect([5.99, 6, 20.99, 21, 23.99].map(closed)).toEqual([true, false, false, true, true]);
  for (const trimmed of [false, true]) {
    const sign = trimmed ? -1 : 1;
    expect(swing(3.5, 12, trimmed)).toBe(sign);
    expect(swing(period + 3.5, 12, trimmed)).toBe(sign);
    for (let i = 0; i < 200; i++) {
      expect(swing(i / 10, 21.05, trimmed)).toBe(.5 * sign);
      expect(swing(i / 10, 22, trimmed)).toBe(0);
    }
  }
});

test.each([false, true])('each working surface can be read from the same clock, wet %s', wet => {
  let pinned = 0, aligned = 0, clear = 0;
  for (let i = 0; i < 300; i++) {
    const now = 438 + i / 30;
    expect(pinFits(now, wet)).toBe(notch(now, wet) >= .97);
    expect(linesUp(now, 438, wet)).toBe(Math.abs(chute(now, 438, wet)) <= .28);
    if (pinFits(now, wet)) pinned++;
    if (linesUp(now, 438, wet)) aligned++;
    if (opening(now, wet) > .95) clear++;
    expect(linesUp(now + 21, 438, wet)).toBe(true);
  }
  expect(pinned).toBeGreaterThan(45); expect(pinned).toBeLessThan(160);
  expect(aligned).toBeGreaterThan(32); expect(aligned).toBeLessThan(100);
  expect(clear).toBeGreaterThan(73); expect(clear).toBeLessThan(180);
});

test('the fold follows the saved occurrence', () => {
  expect([1, 2, 3, 4].map(foldOf)).toEqual(['fan', 'beak', 'step', 'fan']);
});
