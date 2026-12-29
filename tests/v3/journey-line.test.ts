import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
// @ts-expect-error Plain JavaScript shared with the mission runner.
import { line } from '../../tools/v3/journey-line.mjs';

const get = (n: number) => JSON.parse(readFileSync(new URL('./journey/kept/m' + n + '.json', import.meta.url), 'utf8'));
const start = () => ({
  after: 0, through: 1, reached: 1, saved: ['m1'], frame: 10, events: [{ down: true }], falls: [{ how: 'scene' }],
});
const next = () => ({
  after: 1, through: 2, reached: 2, saved: ['m2-king', 'm2'], frame: 30, events: [{ cause: 'lost' }], falls: [{ how: 'fell' }],
});
const open = () => [{ run: start(), handoffs: [get(1)] }, { run: next(), continued: get(1), handoffs: [get(2)] }];

test('join the exact retained payload and keep all failure signals', () => {
  const report = line(open());
  expect(report.through).toBe(2);
  expect(report.frames).toBe(40);
  expect(report.losses).toHaveLength(1);
  expect(report.lost).toHaveLength(1);
  expect(report.falls).toHaveLength(1);
  expect(report.complete).toBe(false);
});

test('a matching title and progress total do not prove continuity', () => {
  const rows = open();
  rows[1]!.continued.kept['test-one.world'] += ' ';
  expect(() => line(rows)).toThrow(/join/);
  expect(() => line(open().slice(1))).toThrow(/join/);
  const broken = open();
  broken[1]!.run.reached = 1;
  expect(() => line(broken)).toThrow(/unfinished/);
  const wrong = open();
  wrong[1]!.handoffs[0] = get(1);
  expect(() => line(wrong)).toThrow(/handoff/);
});
