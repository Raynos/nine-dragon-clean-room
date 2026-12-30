import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { M } from '../../src/metrics';
import { FallCam } from '../../src/move/fall-cam';
import { floor, Hands, yard } from './hands';

it.each([16 / 9, 390 / 844])('shows the second roof under his feet on the way across at aspect %f', async aspect => {
  const place = await yard([floor(250, 2.6, -1.3), floor(250, 2.6, 15.9)]);
  const h = new Hands(place, { x: 0, y: 250.03, z: 0 }), cam = new SpringCamera(place.phys), lens = new FallCam(h.hero, cam);
  cam.pitch = .055;
  cam.yaw = -Math.PI / 2;
  const lamp = { id: 'at the rail', x: 13.5, y: 251.9, z: 0, land: { x: 14.6, y: 250, z: 0 }, rail: 1.1 };
  const frame = () => {
    h.tick(); h.tick();
    lens.update(2 * M.tick, aspect);
    cam.update(2 * M.tick, h.hero.pos, aspect);
  };
  for (let i = 0; i < 30; i++) frame();
  h.hero.hookTo(lamp);
  let outer = 0, down = 0, near = 0;
  for (let i = 0; i < 32; i++) {
    frame();
    const { eye, look } = cam;
    expect(cam.yaw).toBeCloseTo(-Math.PI / 2, 5);
    expect(cam.pitch).toBeCloseTo(.055, 5);
    expect(cam.heroShown).toBe(true);
    if (h.hero.st !== 'zip') continue;
    const x = lamp.land.x - eye.x, y = lamp.land.y - eye.y;
    const error = Math.atan2(y, x) - look.pitch;
    outer = Math.max(outer, Math.abs(Math.tan(error) / Math.tan(cam.fov * Math.PI / 360)));
    down = Math.max(down, -look.pitch);
    if (h.hero.pos.x > 7) near++;
  }
  expect(near).toBeGreaterThan(2);
  expect(outer).toBeLessThan(.85);
  expect(down).toBeGreaterThan(.12);
  expect(down).toBeLessThan(.32);
  for (let i = 0; i < 25; i++) frame();
  expect(cam.look.pitch).toBeCloseTo(.055, 2);
  expect(cam.shot.boom).toBeCloseTo(1, 2);
  h.remove();
});
