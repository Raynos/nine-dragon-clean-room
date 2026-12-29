import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
// @ts-expect-error Plain JavaScript from the walk harness.
import { record } from '../../tools/v3/journey-save.mjs';

const original = JSON.parse(readFileSync(new URL('./coach/m2.json', import.meta.url), 'utf8')).kept;
const mine = 'test-one.both-hands.mine.1', hero = 'test-one.both-hands.hero.1';

test('the joined walk preserves the exact storage including the earned King cut', () => {
  const saved = record(original, 2, 'king');
  expect(saved.row).toBe('Continue');
  expect(saved.player.level).toBe(2);
  for (const [key,value] of Object.entries(saved.kept)) expect(value).toBe(original[key]);
  expect(saved.kept[mine]).toBe(original[mine]);
  expect(saved.kept[hero]).toBe(original[hero]);
  const extra = { ...original, 'nine-dragon loads': 'counter', 'both-hands.mark': '12345', 'test-one.device': 'machine' };
  expect(record(extra, 2, 'king').kept).toEqual(saved.kept);
  expect(record(original, 2)).toBeNull();
  expect(record(original, 6, 'one-stair')).toBeNull();
});

test('the joined walk waits for the matching normal save and rejects earlier or missing steps', () => {
  const before = JSON.parse(original[mine]), person = JSON.parse(original[hero]);
  before.parts.beat.at = {};
  const source = { ...original, [mine]: JSON.stringify(before) };
  expect(record(source, 1)?.after).toBe('m1');
  expect(record(source, 2, 'king')).toBeNull();
  expect(record({ ...source, [mine]: '' }, 1)).toBeNull();
  person.parts.ease.level = 'easy';
  expect(record({ ...source, [hero]: JSON.stringify(person) }, 1)).toBeNull();
  before.parts.story.over.push({ id: 'm3', how: 'done' });
  expect(record({ ...source, [mine]: JSON.stringify(before) }, 1)).toBeNull();
  expect(record({ ...source, [mine]: JSON.stringify(before) }, 3)).toBeNull();
});
