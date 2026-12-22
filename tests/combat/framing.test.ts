// The fight's camera keeps its manners: it turns nothing while a hand is on it, and no faster than it should after.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { FRAME } from '../../src/combat/data';
import { Framing, Glide, spin } from '../../src/combat/framing';
import { angDiff, clamp, damp } from '../../src/core/rng';
import { ring } from './ring';

const ASPECT = 402 / 874, DT = 1 / 30;
const setup = async (aspect = ASPECT) => {
  const r = await ring({ level: 1 }), [f] = r.face(['cleaver_boy'], 3);
  // he stands there and does nothing: it is the camera that is looked at (left to himself he goes somewhere else, foes/idle.ts)
  f.begin = () => {}; f.hold(Infinity);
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

/** the most a turn's speed changes from one picture to the next (rad/s), going to `there` and, on the way, called back to 0; and where it ends */
function jerk(turn: (v: number, d: number, max: number, dt: number) => number, there: number): { most: number; end: number } {
  const dt = 1 / 60;
  let x = 0, v = 0, most = 0;
  for (let i = 0; i < 300; i++) { const to = i > 24 && i < 80 ? 0 : there, next = turn(v, to - x, 3.4, dt); most = Math.max(most, Math.abs(next - v)); v = next; x += v * dt; }
  return { most, end: x };
}
it('a turn gets going, turns back and comes to rest over a few pictures', () => {
  for (const there of [0.3, 1.2, 2.8]) { const { most, end } = jerk(spin, there); expect(most).toBeLessThanOrEqual(FRAME.turnPush / 60 + 1e-9); expect(end).toBeCloseTo(there, 2); }
  // (as it was: at full speed, and the other way, from one picture to the next)
  const old = (_: number, d: number, max: number, dt: number) => clamp((d * (1 - Math.exp(-FRAME.ease * dt))) / dt, -max, max);
  expect(jerk(old, 2.8).most).toBeGreaterThan(3);
});
it('so do its tilt and its climb over his head, and what they were is caught', () => {
  const most = (go: () => number) => { let a = 0, b = 0, m = 0; for (let i = 0; i < 90; i++) { const c = go(); m = Math.max(m, Math.abs(c - 2 * b + a)); a = b; b = c; } return { m, end: b }; };
  const g = new Glide(), now = most(() => g.to(2.3, FRAME.up, 1 / 60, FRAME.climbPush));
  expect(now.m).toBeLessThan(0.035); expect(now.end).toBeCloseTo(2.3, 2);
  let x = 0;
  expect(most(() => (x = damp(x, 2.3, FRAME.up, 1 / 60))).m).toBeGreaterThan(0.3);
});
