import { expect, test } from 'vitest';
// @ts-expect-error a plain script
import { PARTS, partClock, summary } from '../tools/bench/parts.mjs';

test('each part is given only its own time, and the parts add up to the frame', () => {
  let t = 0;
  const clock = partClock(Object.keys(PARTS), () => t), spend = (ms: number) => { t += ms; };
  clock.begin(); spend(1);
  clock.enter('logic'); spend(2);
  clock.enter('physics'); spend(5); clock.leave();
  spend(1); clock.leave();
  clock.enter('main'); spend(3);
  clock.enter('shadow'); spend(4); clock.leave();
  clock.enter('mirror'); spend(2); clock.leave();
  spend(1); clock.leave();
  const own = clock.end();
  expect(own).toMatchObject({ rest: 1, logic: 3, physics: 5, main: 4, shadow: 4, mirror: 2 });
  expect(Object.values(own as Record<string, number>).reduce((a, b) => a + b)).toBe(t);
});

test('the busy figure is the dearest frames, not the average', () => {
  const zero = Object.fromEntries(Object.keys(PARTS).map((name) => [name, 0]));
  const draws = { main: [10, 30], shadow: [5, 9], mirror: [2, 3], post: [1, 1] };
  const frames = Array.from({ length: 100 }, (_, i) => ({ gap: 16, draws, own: { ...zero, main: i < 5 ? 40 : 4 } }));
  const read = summary(frames);
  expect(read.parts.main).toEqual({ middle: 4, busy: 40, worst: 40 });
  expect(read.draws.busy).toBe(18);
});
