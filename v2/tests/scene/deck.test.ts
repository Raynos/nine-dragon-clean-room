import { expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { along } from '../../src/core/track';
import { deckSlope } from '../../src/scene/deck';
import { Score } from '../../src/scene/score';

function pose(yaw: number, grade: number) {
  const k = 1 / Math.hypot(1, grade);
  const rot = along({ dx: k * Math.sin(yaw), dy: k * grade, dz: k * Math.cos(yaw) });
  return { x: -36, y: 261, z: -12, yaw, rot };
}

it.each([[0, .13], [-Math.PI / 2, -.16], [.71, .11], [-1.31, 0]])(
  'keeps the camera, target and passenger on the same deck at yaw %s and grade %s', (yaw, grade) => {
    const frame = pose(yaw, grade), slope = deckSlope({ prev: frame, pose: frame }, .38);
    const score = new Score({
      id: 'slope', kind: 'framed', length: 8, aboard: { ride: 'monorail', car: 2 },
      cast: { ling: { at: [.5, -2], height: 1.58 } },
      lines: [{ id: 'ling.new-here', who: 'ling', at: .5 }],
      shots: [{ name: 'Window', t: 0, frame: [[.5,1.415,-2]], from: [-.17,1.38,-1], az: 0, el: 0, fov: 35 }],
    }, { take: () => 1, length: lengthOf, words: wordsOf });
    const live = {
      base: frame, grade: slope, aspect: 16 / 9,
      // A moving platform's collider can be a tick ahead of its visible deck.
      floor: ({ y }: { y: number }) => y + .08,
      hero: { pos: frame, facing: 0, vel: { x: 0, y: 0, z: 0 } },
    };
    const actor = score.actor('ling', 1, live);
    expect(actor.pos.y).toBeCloseTo(261 - 2 * grade);
    expect(actor.on?.y).toBeCloseTo(actor.pos.y);
    const shot = score.lens(1, live);
    expect(shot.centre.y - actor.pos.y).toBeCloseTo(1.415);
    expect(shot.eye.y).toBeCloseTo(261 + 1.38 - grade);
  });

it('interpolates the rendered deck across a rail transition and a quaternion sign change', () => {
  const a = pose(0, -.25), b = pose(0, .25);
  const { x,y,z,w } = b.rot;
  b.rot = { x:-x, y:-y, z:-z, w:-w };
  expect(deckSlope({ prev: a, pose: b }, .5).z).toBeCloseTo(0, 6);
  expect(deckSlope({ prev: a, pose: b }, 0).z).toBeCloseTo(-.25, 6);
  expect(deckSlope({ prev: a, pose: b }).z).toBeCloseTo(.25, 6);
});
