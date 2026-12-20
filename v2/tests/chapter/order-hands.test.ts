import { expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { orderHands } from '../../src/chapter/order-hands';
import { LAST_TUESDAY } from '../../src/chapter/order-scene';
import { Score } from '../../src/scene/score';

it.each([1, 2])('stages the pulse, fracture and carbon against the actual dialogue (take %s)', take => {
  const score = new Score(LAST_TUESDAY, { take: () => take, length: lengthOf, words: wordsOf });
  const base = { ...LAST_TUESDAY.origin!, yaw: 0 };
  const live = { base, aspect: 16 / 9, hero: { pos: base, facing: 0, vel: { x: 0, y: 0, z: 0 } } };
  const line = (id: string) => score.lines.find(l => l.id === id)!;
  const at = (t: number) => {
    const cast = new Map(Object.keys(LAST_TUESDAY.cast).map(who => [who, { ...score.actor(who, t, live), talk: 0 }]));
    orderHands(t, score, cast);
    return (who: string) => cast.get(who)!;
  };
  const light = at(line('ling.seal').t);
  const wrist = light('courier').contact!.left!;
  expect(light('ma').contact!.weight).toBe(1);
  expect(light('ma').contact!.left!.y).toBeGreaterThan(wrist.y);
  expect(light('ma').contact!.right!.y).toBeLessThanOrEqual(wrist.y + .02);

  // The two hands take turns against the wall. A still wrist over the gap
  // lets the shift of the masonry, rather than speech gestures, read.
  const touch = at(line('ma.ride').t - .17)('courier').contact!;
  const moved = at(line('you.moved').t)('courier').contact!;
  expect(touch.weight).toBe(1);
  expect(touch.right).toEqual(moved.right);
  expect(touch.right!.z - base.z).toBeCloseTo(-.873);
  const trace = at(line('ma.chalk').t);
  expect(trace('courier').contact).toBeUndefined();
  const mark = trace('ma').contact!.right!;
  expect(mark.x).toBeGreaterThan(touch.right!.x);
  expect(at(line('ma.chalk').end)('ma').contact!.right!.y).toBeLessThan(mark.y - .06);

  const sign = at(line('ma.sign').t + 1.5);
  expect(sign('ma').contact!.weight).toBe(1);
  const copy = at(line('ling.order').t);
  expect(copy('courier').contact!.left!.y).toBeGreaterThan(sign('courier').contact!.left!.y);
  expect(copy('ling').contact!.left!.pinch).toBe(true);
  expect(copy('ling').contact!.right!.y).toBeLessThan(copy('courier').contact!.left!.y);
  expect(at(line('ling.order').t + 1)('ling').contact).toBeUndefined();

  // Stay in front of the solid pier in both layouts, including the cuts
  // between close views of the two faces either side of the fracture.
  for (const aspect of [16 / 9, 9 / 16]) for (const s of score.shots) {
    for (const u of [0, .5, .99]) {
      const { eye } = score.lens(s.t + u * (s.end - s.t), { ...live, aspect });
      expect(eye.z - base.z, s.name).toBeGreaterThan(-.92);
    }
  }
});
