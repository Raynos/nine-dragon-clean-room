import { expect, it } from 'vitest';
import type { SpringCamera } from '../../src/actors/camera';
import { angDiff } from '../../src/core/rng';
import { comes, looksAt } from '../../src/move/turns';

const here = { x: 0, z: 0 };
it.each([30, 60, 90])('reveals the enemies behind the hatch with a bounded pan at %i Hz', (hz) => {
  const cam = { yaw: Math.PI * 2 } as SpringCamera;
  const turn = looksAt(cam, () => ({ x: .02, z: 4 }), here, () => true);
  let rate = 0, top = 0, push = 0;
  for (let frame = 0; frame < hz * 2; frame++) {
    const was = cam.yaw;
    turn(1 / hz);
    const v = Math.abs(angDiff(was, cam.yaw)) * hz;
    top = Math.max(v, top);
    push = Math.max(Math.abs(v - rate) * hz, push);
    rate = v;
    if (frame === Math.round(hz * .9)) expect(Math.abs(angDiff(cam.yaw, Math.PI))).toBeLessThan(.78);
  }
  expect(top).toBeLessThanOrEqual(3.42);
  expect(push).toBeLessThanOrEqual(15);
  expect(Math.abs(angDiff(cam.yaw, Math.PI))).toBeLessThan(.012);
});

it('waits for him to stop, brakes immediately on movement and gives up to a look even during the turn', () => {
  const cam = { yaw: 0 } as SpringCamera;
  let still = false;
  const turn = looksAt(cam, () => ({ x: 3, z: 0 }), here, () => still);
  for (let i = 0; i < 20; i++) turn(1 / 30);
  expect(cam.yaw).toBe(0);
  still = true;
  for (let i = 0; i < 10; i++) turn(1 / 30);
  expect(cam.yaw).toBeLessThan(-.45);
  still = false;
  const last = cam.yaw;
  turn(1 / 30);
  expect(cam.yaw).toBe(last);
  still = true;
  turn(1 / 30);
  expect(Math.abs(cam.yaw - last)).toBeLessThan(.02);
  cam.yaw += .3;
  const player = cam.yaw;
  for (let i = 0; i < 30; i++) turn(1 / 30);
  expect(cam.yaw).toBe(player);
});

it('takes the short turn to the other car, even across wrap, and permanently yields to a step', () => {
  const cam = { yaw: 3 } as SpringCamera;
  let still = true;
  const turn = comes(cam, -2, () => still);
  turn(1 / 30);
  expect(cam.yaw).toBeGreaterThan(3);
  expect(cam.yaw).toBeLessThan(3.02);
  for (let i = 0; i < 6; i++) turn(1 / 30);
  still = false;
  const last = cam.yaw;
  turn(1 / 30);
  still = true;
  for (let i = 0; i < 20; i++) turn(1 / 30);
  expect(cam.yaw).toBe(last);
});
