// The fight's camera keeps its manners: it turns nothing while a hand is on it, and no faster than it should after.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { FRAME } from '../../src/combat/data';
import { Framing } from '../../src/combat/framing';
import { angDiff } from '../../src/core/rng';
import { ring } from './ring';

const ASPECT = 402 / 874, DT = 1 / 30;
const setup = async (aspect = ASPECT) => {
  const r = await ring({ level: 1 }), [f] = r.face(['cleaver_boy'], 3);
  f.begin = () => {};
  const cam = new SpringCamera(r.fight.phys), framing = new Framing(cam, r.fight);
  const step = () => { r.tick(); r.tick(); framing.update(DT, r.hero.pos, aspect); cam.update(DT, r.hero.pos, aspect); };
  return { r, f, cam, step };
};

it('while the player turns it, it goes where they turn it and nowhere else', async () => {
  const { cam, step } = await setup();
  cam.yaw = 1.5;
  let yaw = cam.yaw;
  for (let i = 0; i < 90; i++) { cam.turn(0.004, 0); yaw -= 0.004; step(); expect(cam.yaw).toBeCloseTo(yaw, 9); }
  for (let i = 0; i < Math.floor(FRAME.handsOff / DT) - 1; i++) { step(); expect(cam.yaw).toBeCloseTo(yaw, 9); }
});
// (an upright phone sees half as far to the side, so there it may turn faster: each is held to its own limit)
it.each([['upright', 402 / 874, FRAME.turnFar * FRAME.tallFar], ['wide', 874 / 402, FRAME.turnFar]] as const)('left alone it comes round to the foe, never faster than its limit, and then stands still (%s)', async (_, aspect, limit) => {
  const { r, f, cam, step } = await setup(aspect);
  cam.yaw = 2.6;
  for (let i = 0; i < 120; i++) { const was = cam.yaw; step(); expect(Math.abs(cam.yaw - was)).toBeLessThanOrEqual(limit * DT + 1e-9); }
  const off = Math.abs(angDiff(cam.yaw, Math.atan2(r.hero.pos.x - f.pos.x, r.hero.pos.z - f.pos.z)));
  expect(off, 'he is in the picture').toBeLessThan(r.fight.halfView);
  f.tick = () => {}; // both stand: so does the camera
  for (let i = 0; i < 30; i++) step();
  const still = cam.yaw;
  for (let i = 0; i < 90; i++) step();
  expect(Math.abs(cam.yaw - still)).toBeLessThan(0.03);
});
it('the player\'s own yaw and pitch come back untouched when the fight is over', async () => {
  const { r, f, cam, step } = await setup();
  cam.pitch = -0.1;
  for (let i = 0; i < 60; i++) step();
  expect(cam.look.pitch).toBeLessThan(-0.2);
  r.fight.remove(f);
  for (let i = 0; i < 120; i++) step();
  expect(cam.pitch).toBe(-0.1);
  expect(cam.look.pitch).toBeCloseTo(-0.1, 2);
  expect(cam.shot.boom).toBeCloseTo(1, 2);
});
