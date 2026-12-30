import { expect, it } from 'vitest';
import { Face } from '../../src/hero/anim/face';

function closed(hz: number, turn: (s: number) => [number, number], seconds: number) {
  const face = new Face(() => .75);
  const moments: number[] = [];
  let shut = false;
  for (let n = 0; n < seconds * hz; n++) {
    const t = n / hz;
    face.update(1/hz, null, 0, ...turn(t));
    if (face.lid > .68 && !shut) moments.push(t);
    shut = face.lid > .68;
  }
  return moments;
}

it.each([24, 30, 60])('lets Ho check the pail and catch the reply without shutting his eyes twice at %i Hz', hz => {
  // In a portrait take he went from (.112, .154) to (.436, .395),
  // then back towards (.017, .123) under a second later.
  const moments = closed(hz, t => t < 1 ? [.112, .154] : t < 1.8 ? [.436, .395] : [.017, .123], 3.7);
  expect(moments).toHaveLength(1);
  expect(moments[0]).toBeGreaterThan(3);
});

it('can bring the next blink onto a glance, without turning a sequence of looks into a flutter', () => {
  const due = closed(30, t => t < 2.6 ? [0, 0] : [.42, .16], 3.6);
  expect(due).toHaveLength(1);
  expect(due[0]).toBeLessThan(2.9);
  const large = closed(30, t => [Math.floor(Math.max(0, t - .7) * 3) % 2 ? -.47 : .47, 0], 1.98);
  expect(large).toHaveLength(1);
  expect(large[0]).toBeGreaterThan(1);
});
