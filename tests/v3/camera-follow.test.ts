import { expect, test } from 'vitest';
import { FOV_TALL, FOV_WIDE, SpringCamera } from '../../src/actors/camera';
import { M } from '../../src/metrics';
import { box, rig } from '../bot';

const screens = [['desktop', 1440 / 900], ['portrait', 402 / 874], ['landscape', 874 / 402]] as const;
for (const [name, aspect] of screens) {
  test(name + ' starts in the requested shot, including a zero-time draw and a cut out of a cramped room', async () => {
    const { phys } = await rig([box(0, 53, 12, 10, 3, .2)]);
    const feet = { x: 0, y: 50.03, z: 0 }, wide = aspect >= 1;
    try {
      for (const dt of [0, M.tick, 1 / 30]) {
        const cam = new SpringCamera(phys);
        cam.pitch = -.1;
        const check = () => {
          cam.update(dt, feet, aspect);
          expect(cam.fov).toBe(wide ? FOV_WIDE : FOV_TALL);
          expect(cam.sees(feet, aspect)).toBe(true);
          expect(cam.arm).toBeCloseTo(cam.boom(aspect), 4);
          expect(cam.shoulder.x - cam.hub.x).toBeCloseTo(wide ? M.shoulderWide : M.shoulderTall, 4);
          expect(cam.look.yaw).toBeCloseTo(cam.yaw, 5);
        };
        check();
        cam.cut();
        cam.update(dt, { ...feet, z: 11.43 }, aspect);
        expect(cam.arm).toBeLessThan(.2);
        expect(phys.holds(.002, cam.eye)).toBe(false);
        cam.cut();
        check();
      }
    } finally { phys.world.free(); }
  });
}

test('a cut beside a close post chooses the free shoulder on the first draw', async () => {
  for (const post of [-1, 1]) {
    const { phys } = await rig([box(.65 * post, 52, 0, .13, 2, .24)]);
    try {
      const cam = new SpringCamera(phys), feet = { x: 0, y: 50.03, z: 0 };
      for (const dt of [0, M.tick, 1 / 30]) {
        cam.update(.3, { ...feet, z: 3 }, 1.6);
        cam.cut();
        cam.update(dt, feet, 1.6);
        expect(cam.shoulder.x * post).toBeCloseTo(-M.shoulderWide, 4);
        expect(cam.sees(feet, 1.6)).toBe(true);
        expect(phys.holds(M.lensRadius - .005, cam.shoulder)).toBe(false);
        expect(phys.holds(M.lensRadius - .005, cam.eye)).toBe(false);
      }
    } finally { phys.world.free(); }
  }
});

