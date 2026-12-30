import { expect, it } from 'vitest';
import { BodySounds, type Moves } from '../../src/audio/body-sounds';
import type { PlayOpts } from '../../src/audio/types';

function climb(hz = 60) {
  const lip = { x: -18.21, y: 253.03, z: 117, nx: 1, nz: 0 };
  const h: Moves = {
    pos: { x: -17.84, y: 251.11, z: 117 }, vel: { x: 0, y: -8, z: 0 }, grounded: false, st: 'move',
    place: { phys: { below: (x, y) => x < lip.x ? { t: y - lip.y, floor: 'tile' } : null } },
  };
  const cues: { id: string; how?: PlayOpts }[] = [];
  const sound = new BodySounds(h, { play: (id, how) => cues.push({ id, how }), loop: () => {} }, () => true);
  const feet = { L: { ...h.pos, planted: false }, R: { ...h.pos, planted: false } };
  const hands = { L: { ...h.pos, z: 116.77 }, R: { ...h.pos, z: 117.23 } };
  function frame(change: Partial<Moves> = {}, cut = false) {
    Object.assign(h, change);
    sound.update(1 / hz, cut ? null : feet, undefined, undefined, 0, h.st === 'wallrun' ? feet : hands);
  }
  return { lip, hands, feet, frame, hear: (what: string) => cues.filter(c => c.id === what) };
}

it.each([30, 60, 120])('the first hand catches the wet roof, then releases it only once (%i Hz)', hz => {
  const { lip, hands, frame, hear } = climb(hz);
  frame(); frame({ st: 'hang', lip, vel: { x: 0, y: 0, z: 0 } });
  expect(hear('ledge_grip')).toHaveLength(0);
  Object.assign(hands.L, { x: lip.x + .03, y: lip.y - .02 });
  frame();
  expect(hear('ledge_grip')[0]?.how?.pos).toEqual({ x: lip.x, y: lip.y, z: 116.77 });
  expect(hear('step_tile')).toHaveLength(1);
  expect(hear('step_wet')).toHaveLength(1);
  Object.assign(hands.R, { x: lip.x + .02, y: lip.y - .01 });
  for (let i = 0; i < hz; i++) frame();
  frame({ st: 'mantle' });
  expect(hear('ledge_grip')).toHaveLength(1);
  expect(hear('ledge_release')).toHaveLength(0);
  hands.R.x = hands.L.x = -18.6;
  frame(); frame({ st: 'move', lip: null });
  expect(hear('ledge_release')).toHaveLength(1);
  expect(hear('ledge_release')[0].how?.pos?.x).toBeCloseTo(lip.x);
});

it('a cut while hanging forgets the hold without adding a slide', () => {
  const { lip, hands, frame, hear } = climb();
  Object.assign(hands.R, lip);
  frame({ st: 'hang', lip });
  frame({}, true); frame({ st: 'move', lip: null });
  expect(hear('ledge_grip')).toHaveLength(1);
  expect(hear('ledge_release')).toHaveLength(0);
});

it('uses alternating boot contacts on the vertical face even with no horizontal movement', () => {
  const { lip, feet, frame, hear } = climb();
  frame({ st: 'wallrun', wall: lip, vel: { x: 0, y: 6, z: 0 } });
  expect(hear('step_stone')).toHaveLength(0);
  feet.L.x = lip.x + .01;
  for (let i = 0; i < 15; i++) frame();
  feet.L.x += .28;
  feet.R.x = lip.x + .04;
  for (let i = 0; i < 15; i++) frame();
  expect(hear('step_stone')).toHaveLength(2);
  expect(hear('step_stone')[0].how?.pos?.x).toBeCloseTo(lip.x);
});
