import { expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { ARRIVAL, ARRIVAL_SPEECH, pointAtTowel } from '../../src/chapter/direction';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { StackCity } from '../../src/ground/stack';
import { BLUE_TOWEL, SKY_BRIDGES } from '../../src/look/street-plan';
import { Score } from '../../src/scene/score';
import { edges, inFrame, wrap } from '../../src/scene/shot';

const base = { ...ARRIVAL.origin!, yaw: 0 };
const stage = (aspect: number) => ({ base, aspect, hero: { pos: base, facing: Math.PI / 2, vel: { x: 0, y: 0, z: 0 } } });
const film = (take: number) => new Score(ARRIVAL, { take: () => take, length: lengthOf, words: wordsOf });
const towel = { ...BLUE_TOWEL, y: base.y + BLUE_TOWEL.y };
const aspects = [16 / 9, 402 / 874, 844 / 390];

it.each([1, 2])('keeps both friends on the recorded exchange, then gives the street back on take %i', take => {
  const score = film(take),
    [there, answer, strike, late] = score.lines;
  const live = stage(16 / 9);
  expect(score.lines.map(l => l.id)).toEqual(ARRIVAL_SPEECH);
  expect(there.t).toBeCloseTo(7.1);
  expect(answer.t - there.end).toBeCloseTo(0.87);
  expect(strike.t - answer.end).toBeCloseTo(0.59);
  expect(late.t - strike.end).toBeCloseTo(1.35);
  expect(score.length - late.end).toBeCloseTo(2.4);
  const shan = (t: number) => score.actor('shan', t, live);
  const point = there.t + 0.76;
  expect(shan(point).lookAt).toEqual(towel);
  const palm = pointAtTowel(point - there.t)!.left!;
  expect(palm.palm!.fingers).toEqual([expect.closeTo(towel.x - palm.x, 5), expect.closeTo(towel.y - palm.y, 5), expect.closeTo(towel.z - palm.z, 5)]);
  expect(pointAtTowel(-0.6)).toBeUndefined();
  expect(pointAtTowel(answer.t - there.t)).toBeUndefined();
  const at = shan(strike.t + 1);
  expect(at.lookAt!.x).toBeCloseTo(base.x);
  expect(at.lookAt!.z).toBeCloseTo(base.z);
  const friend = score.actor('courier', strike.t + 1, live);
  expect(friend.lookAt!.x).toBeCloseTo(at.pos.x);
  expect(friend.lookAt!.z).toBeCloseTo(at.pos.z);
  // Facing a friend while taking a backwards step used to make Shan
  // spin away, turn back and turn once more before he set off.
  let last = shan(late.t - 0.2),
    travel = 0;
  for (let t = late.t - 0.2; t < score.length; t += 1 / 60) {
    const step = shan(t);
    travel += Math.abs(wrap(step.facing - last.facing));
    last = step;
  }
  expect(travel).toBeLessThan(Math.PI + 0.68);
  expect(last.pos.x - base.x).toBeCloseTo(2.15);
  expect(last.pos.z - base.z).toBeCloseTo(1.25);
  expect(last.facing).toBeCloseTo(Math.PI / 2, 1);
  expect(score.lens(score.length - 0.02, live).play).toBe(1);
});

it.each(aspects.flatMap(aspect => [1, 2].map(take => [aspect, take] as const)))(
  'shows the crossing, bridge, hand, faces and exit at aspect %f, take %i',
  (aspect, take) => {
    const live = stage(aspect),
      score = film(take);
    const lens = (t: number) => score.lens(t, live);
    const mark = (x: number, y: number, z: number) => ({ x: base.x + x, y: base.y + y, z: base.z + z });
    expect(inFrame(lens(1.6), { at: mark(1.83, 0.02, -0.66), r: 0.05 }, aspect)).toBe(true);
    const bridge = SKY_BRIDGES[0];
    expect(inFrame(lens(5.4), { at: { x: bridge.x, y: base.y + bridge.y, z: base.z }, r: 0.6 }, aspect)).toBe(true);
    const speech = score.lines[0].t;
    expect(inFrame(lens(speech + 0.7), { at: pointAtTowel(0.7)!.left!, r: 0.068 }, aspect)).toBe(true);
    expect(inFrame(lens(speech + 2.53), { at: towel, r: 0.32 }, aspect)).toBe(true);
    for (const [i, who] of ['shan', 'courier', 'shan', 'shan'].entries()) {
      const line = score.lines[i],
        t = line.t + 0.53,
        p = score.actor(who, t, live).pos;
      const box = edges(lens(t), { at: { ...p, y: p.y + 1.629 }, r: 0.09 }, aspect);
      expect(box.left, who).toBeGreaterThan(-0.98);
      expect(box.right, who).toBeLessThan(0.98);
      expect(box.high, who).toBeLessThan(0.98);
      expect(box.low, who).toBeGreaterThan(-0.45);
    }
    expect(inFrame(lens(score.length - 2.67), { at: mark(36, 1.78, 0.01), r: 1 }, aspect)).toBe(true);
  }
);

it('keeps the lens out of the covered road from the curb to the upper bridge', async () => {
  const phys = await Physics.create();
  new Place(phys, new StackCity().geo);
  for (const aspect of aspects)
    for (const take of [1, 2]) {
      const score = film(take),
        live = stage(aspect);
      for (let t = 0; t < score.length; t += 1 / 60) {
        const { eye } = score.lens(t, live);
        if (phys.holds(0.045, eye)) throw new Error(`Blocked at ${t}s for aspect ${aspect} in ${score.shots[score.shotAt(t)].name}`);
      }
    }
});
