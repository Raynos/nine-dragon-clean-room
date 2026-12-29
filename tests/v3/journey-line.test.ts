import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
// @ts-expect-error Plain JavaScript shared with the mission runner.
import { interruptions, line } from '../../tools/v3/journey-line.mjs';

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

test('a stopped page cannot count as a completed page or lose its failures', () => {
  const stopped = { run: { ...next(), through: 3 }, continued: get(1), handoffs: [get(2)] };
  const resumed = {
    run: { ...next(), after: 2, reached: 3, through: 3, saved: ['m3'] },
    continued: get(2), handoffs: [get(3)],
  };
  const pages = [open()[0], stopped, resumed];
  expect(() => line(pages)).toThrow(/unfinished/);
  expect(interruptions(pages)).toMatchObject({
    through: 3, complete: false, frames: 70, reachedEnding: false,
    stops: [{ page: 2, after: 1, requested: 3, reached: 2, frames: 30 }],
  });
  expect(interruptions(pages).lost).toHaveLength(2);
  expect(() => interruptions(pages.slice(0, 2))).toThrow(/unfinished/);
  resumed.continued.kept['test-one.stood'] += ' ';
  expect(() => interruptions(pages)).toThrow(/join/);
});

test('a valid earlier handoff may be reopened after an attempt which never reached its first exit', () => {
  const stopped = { run: { ...next(), reached: 1, saved: ['m2-king'] }, continued: get(1), handoffs: [] };
  const pages = [open()[0], stopped, open()[1]];
  expect(interruptions(pages)).toMatchObject({ through: 2, frames: 70, stops: [{ after: 1, reached: 1 }] });
  stopped.run.saved.push('m2');
  expect(() => interruptions(pages)).toThrow(/unfinished/);
});

test('an early M11 recording is disclosed only inside the same failed page report', () => {
  const handoffs = Array.from({ length: 12 }, (_, i) => get(i + 1));
  const run = { ...start(), through: 12, reached: 12, saved: handoffs.map(row => row.after) };
  const pages = [{ run, handoffs }];
  expect(() => line(pages)).toThrow(/still in progress/);
  expect(interruptions(pages)).toMatchObject({
    complete: false, through: 12, stops: [], transitions: [{ page: 1, mission: 11, beat: 'warm' }],
  });
  expect(() => interruptions([{ run: { ...run, through: 11, reached: 11 }, handoffs: handoffs.slice(0, 11) }]))
    .toThrow(/still in progress/);
  const key = 'test-one.both-hands.mine.1';
  for (const change of ['m12', 'm11 amid', 'm11']) {
    const row = get(11), mine = JSON.parse(row.kept[key]);
    if (change === 'm12') delete mine.parts.story.on.m12;
    else if (change === 'm11 amid') mine.parts.beat.at['m12 amid'] = 'yes';
    else delete mine.parts.beat.at.m11;
    row.kept[key] = JSON.stringify(mine);
    handoffs[10] = row;
    expect(() => interruptions(pages)).toThrow(/still in progress/);
  }
});
