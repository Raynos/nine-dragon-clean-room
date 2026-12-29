import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import { readGear } from '../../src/game/items';
// @ts-expect-error Plain JavaScript from the walk harness.
import { record } from '../../tools/v3/journey-save.mjs';
// @ts-expect-error Plain JavaScript from the walk harness.
import { changed, continuation, init } from '../../tools/v3/journey-resume.mjs';

const king = JSON.parse(readFileSync(new URL('./coach/m2.json', import.meta.url), 'utf8')).kept;
const mine = 'test-one.both-hands.mine.1';

// For the reader tests only. No edited save goes into a playthrough.
function sample() {
  const parts = JSON.parse(king[mine]);
  parts.parts.beat.at = {};
  return record({ ...king, [mine]: JSON.stringify(parts) }, 1);
}

test('rejects active missions, mismatched totals and non-game keys', () => {
  expect(() => continuation(record(king, 1))).toThrow(/in progress/);
  expect(() => continuation(record(king, 2, 'king'))).toThrow(/intact/);
  const file = sample();
  expect(continuation(file).n).toBe(1);
  expect(() => continuation({ ...file, made: true })).toThrow(/intact/);
  expect(() => continuation({ ...file, player: { ...file.player, level: 12 } })).toThrow(/intact/);
  expect(() => continuation({ ...file, kept: { ...file.kept, 'test-one.device': 'old' } })).toThrow(/intact/);
});

test('copies the exact strings once into an empty local profile', () => {
  const { kept } = sample();
  const local = new Map<string, string>();
  const window = {};
  const page = {
    window: Object.assign(window, { top: window }), location: { hostname: '127.0.0.1' },
    localStorage: { get length() { return local.size; }, setItem: local.set.bind(local), getItem: local.get.bind(local) },
  };
  runInNewContext(init(kept), { ...page, location: { hostname: 'elsewhere.invalid' } });
  expect(local.size).toBe(0);
  runInNewContext(init(kept), page);
  expect(Object.fromEntries(local)).toEqual(kept);
  expect(window).toHaveProperty('journeyRestored', true);
  local.set(mine, 'newer save');
  runInNewContext(init(kept), page);
  expect(local.get(mine)).toBe('newer save');
});

test('a fallback position or earlier inventory fails the Continue check', () => {
  const { expected } = continuation(sample());
  const got = { ...expected, restored: true };
  expect(changed(expected, got)).toEqual([]);
  expect(changed(expected, { ...got, at: { ...got.at, y: got.at.y + 3 } })).toEqual(['position']);
  for (const field of ['coins', 'level', 'xp', 'gear', 'ease', 'place', 'over', 'chose', 'flags'])
    expect(changed(expected, { ...got, [field]: null })).toEqual([field]);
});

test('Foundry rewards reopen in catalogue order while every item and slot stays intact', () => {
  const file = JSON.parse(readFileSync(new URL('./journey/kept/m10.json', import.meta.url), 'utf8'));
  const { expected } = continuation(file), gear = readGear(expected.gear);
  const got = { ...expected, restored: true, gear };
  expect(expected.gear.rewards).toEqual(['bell-runner', 'night-porter']);
  expect(gear.rewards).toEqual(['night-porter', 'bell-runner']);
  expect(changed(expected, got)).toEqual([]);
  for (const rewards of [[], [gear.rewards[0]], [...gear.rewards, gear.rewards[0]]])
    expect(changed(expected, { ...got, gear: { ...gear, rewards } })).toEqual(['gear']);
  for (const field of ['claimBox', 'bag'] as const)
    expect(changed(expected, { ...got, gear: { ...gear, [field]: [...gear[field]].reverse() } })).toEqual(['gear']);
  expect(expected.gear.rewards).toEqual(['bell-runner', 'night-porter']);
});

test('normal Continue checks every earlier choice and flag even when the completion list survives', () => {
  const file = JSON.parse(readFileSync(new URL('./journey/kept/m6.json', import.meta.url), 'utf8'));
  const story = JSON.parse(file.kept[mine]).parts.story, { expected } = continuation(file);
  expect(expected.chose).toEqual(story.chose);
  expect(expected.flags).toEqual(story.flags);
  expect(changed(expected, { ...expected, restored: true, chose: { ...story.chose, 'm20.zhen': 'cut' } })).toEqual(['chose']);
});
