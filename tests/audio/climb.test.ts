import { expect, it } from 'vitest';
import { BodySounds, type Footfall, type Moves } from '../../src/audio/body-sounds';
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
  const hands = { L: { ...h.pos, z: 116.77 }, R: { ...h.pos, z: 117.23 }, lead: { ...h.pos } };
  const steps: Footfall[] = [];
  function frame(change: Partial<Moves> = {}, cut = false) {
    Object.assign(h, change);
    sound.update(1 / hz, cut ? null : feet, e => steps.push(e), undefined, 0, h.st === 'wallrun' ? feet : hands);
  }
  return { lip, hands, feet, steps, frame, hear: (what: string) => cues.filter(c => c.id === what) };
}

it('hears a boot coming down on the rising board behind a kiosk lip', () => {
  const { lip, hands: { lead }, steps, frame } = climb(30);
  const slope = { ...lip, grade: .35 };
  const board = lip.y + .16 * slope.grade;
  const place = { phys: { below: (_: number, y: number) => ({ t: y - board, floor: 'wood' as const }) } };
  frame({ st: 'hang', lip: slope, place });
  Object.assign(lead, { x: lip.x - .16, y: board + .155 });
  frame({ st: 'mantle' });
  expect(steps).toHaveLength(0);
  lead.y = board + .052; frame(); frame();
  expect(steps).toHaveLength(1);
  expect(steps[0].pos.y).toBeCloseTo(board);
  expect(steps[0].surface).toBe('wood');
});

it.each([30, 60, 120])('the lead boot takes weight on the wet roof before he stands (%i Hz)', hz => {
  const { lip, hands: { lead }, frame, hear, steps } = climb(hz);
  frame({ st: 'hang', lip });
  frame({ st: 'mantle' });
  // The knee passes the lip on the outside. The toe only takes weight
  // once over the tile, even if two renders catch the same plant.
  Object.assign(lead, { x: lip.x + .04, y: lip.y + .052, z: 117.17 }); frame();
  Object.assign(lead, { x: lip.x - .16, y: lip.y + .13 }); frame();
  expect(steps).toHaveLength(0);
  lead.y = lip.y + .061; frame();
  const pos = { x: lead.x, y: lip.y, z: lead.z };
  Object.assign(lead, { y: lip.y + .05, z: 117.2 });
  for (let i = 0; i < hz / 4; i++) frame();
  expect(steps).toHaveLength(1);
  expect(steps[0]).toMatchObject({ pos, side: 'R', wet: true, surface: 'tile', landing: false });
  expect(hear('step_tile')).toHaveLength(1);
  expect(hear('step_tile')[0].how?.pos).toEqual(pos);
  expect(hear('step_wet')).toHaveLength(1);
});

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

it('the plant survives missing the high point of the arc on a slow frame', () => {
  const { lip, hands: { lead }, frame, steps } = climb(22);
  frame({ st: 'hang', lip });
  // Measured on either side of the kiosk lip at Dragon Gate, 57 ms apart.
  Object.assign(lead, { x: lip.x + .159, y: lip.y - .07 });
  frame({ st: 'mantle' });
  Object.assign(lead, { x: lip.x - .154, y: lip.y + .049 });
  frame();
  expect(steps).toHaveLength(1);
  expect(steps[0].pos.x).toBeCloseTo(lead.x);
});

it('no extra step climbing down from above or after a cut', () => {
  const { lip, hands: { lead }, frame, steps } = climb();
  Object.assign(lead, { x: lip.x - .1, y: lip.y + .14 });
  frame({ st: 'mantle', pos: { ...lip }, lip });
  lead.y = lip.y + .05; frame();
  frame({}, true); frame();
  expect(steps).toHaveLength(0);
});

it('a cut while hanging forgets the hold without adding a slide', () => {
  const { lip, hands, frame, hear } = climb();
  Object.assign(hands.R, lip);
  frame({ st: 'hang', lip });
  frame({}, true); frame({ st: 'move', lip: null });
  expect(hear('ledge_grip')).toHaveLength(1);
  expect(hear('ledge_release')).toHaveLength(0);
});

it.each([30, 60, 120])('a moving hand closes again at its new spot, with no chatter while held (%i Hz)', hz => {
  const { lip, hands, frame, hear } = climb(hz);
  const vel = { x: 0, y: 0, z: 1.5 };
  for (const hand of [hands.L, hands.R]) Object.assign(hand, { x: lip.x + .03, y: lip.y - .015 });
  frame({ st: 'hang', lip, vel });
  const regrip = (hand: typeof hands.L) => {
    hand.x += .065; hand.y += .09;
    for (let i = 0; i < hz / 5; i++) frame();
    hand.x -= .065; hand.y -= .09; hand.z += .71;
    frame();
    for (let i = 0; i < hz / 4; i++) frame();
  };
  regrip(hands.L);
  regrip(hands.R);
  frame({ vel: { x: 0, y: 0, z: 0 } });
  regrip(hands.L);
  const grips = hear('ledge_grip');
  expect(grips).toHaveLength(3);
  expect(grips[1].how!.pos!.z).toBeCloseTo(117.48);
  expect(grips[2].how!.pos!.z).toBeCloseTo(117.94);
  expect(grips[1].how!.volume).toBeLessThan(grips[0].how!.volume!);
  expect(hear('step_tile')).toHaveLength(3);
});

it('a fast upward stop rings the tin only at the actual underside, never on a normal apex or cut', () => {
  const { frame, hear } = climb();
  const pos = { x: -10.25, y: 250.95, z: 94.67 }, still = { x: 0, y: 0, z: 0 };
  const under = (speed: number, tin: boolean, cut = false) => {
    frame({ pos, vel: { ...still, y: speed }, place: { phys: {
      below: () => null,
      cast: (x, y, z, dx, dy, dz) => tin && x === pos.x && z === pos.z && dy === 1 && dx === 0 && dz === 0
        ? { floor: 'metal', t: 252.71 - y, ny: -1 } : null,
    } } });
    frame({ vel: still }, cut);
    frame(); frame();
  };
  under(5, false); under(.4, true); under(5, true, true);
  expect(hear('rail_pipe')).toHaveLength(0);
  under(4.5, true);
  expect(hear('rail_pipe')).toHaveLength(1);
  expect(hear('rail_pipe')[0].how!.pos).toEqual({ x: -10.25, y: 252.71, z: 94.67 });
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
