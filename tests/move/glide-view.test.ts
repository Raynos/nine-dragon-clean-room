import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { M } from '../../src/metrics';
import { box, floor, yard } from './hands';

it.each([16 / 9, 402 / 874])('looks past an open umbrella at the landing, aspect %f', async aspect => {
  const place = await yard([floor(244, 10, 0)]);
  const p = { x: 0, y: 262, z: 0 };
  const cam = new SpringCamera(place.phys);
  const shoulder = aspect < 1 ? M.shoulderTall : M.shoulderWide;
  cam.yaw = 0;
  cam.pitch = -1.35;
  const settle = () => { for (let i = 0; i < 120; i++) cam.update(M.tick, p, aspect); };
  settle();
  expect(cam.eye.x).toBeCloseTo(shoulder, 2);
  cam.gliding = true;
  settle();
  // The centre ray in open air clears the 88 cm radius plus hand motion.
  expect(cam.eye.x).toBeGreaterThan(1.08);
  expect(cam.eye.x).toBeLessThan(1.3);
  expect(cam.look.yaw).toBeCloseTo(0, 2);
  expect(cam.look.pitch).toBeCloseTo(-1.35, 2);
  expect(cam.sees(p, aspect)).toBe(true);
  cam.pitch = -.15; settle();
  expect(cam.eye.x).toBeCloseTo(shoulder, 2);
  cam.pitch = -1.35; settle();
  cam.gliding = false; settle();
  expect(cam.eye.x).toBeCloseTo(shoulder, 2);
});

it('sweeps the extra distance before going out from under the canopy', async () => {
  const place = await yard([box(1.125, 260, 0, .375, 20, 5)]);
  const cam = new SpringCamera(place.phys);
  cam.pitch = -1.3; cam.yaw = 0; cam.gliding = true;
  for (let i = 0; i < 120; i++) {
    cam.update(M.tick, { x: 0, y: 261, z: 0 }, .48);
    expect(cam.eye.x).toBeLessThan(.75 - M.lensRadius);
  }
});
