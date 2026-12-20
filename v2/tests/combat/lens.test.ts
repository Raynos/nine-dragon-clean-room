// The switch between third and first person: smooth, and never through a wall.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { fightLens } from '../../src/combat/lens';
import { RULES } from '../../src/combat/data';
import { M } from '../../src/metrics';
import { box, rig } from '../bot';

it('runs from the boom to the eye and back without a jump, and never touches a solid, in a 1.6 m alley too', async () => {
  const place = await rig([box(1, 53, 0, 0.2, 3, 8), box(-1, 53, 0, 0.2, 3, 8), box(0, 53, 2.6, 2, 3, 0.2)]), { phys } = place;
  for (const [x, z] of [[0, 0], [12, 12]]) for (const aspect of [16 / 9, 9 / 16]) for (const yaw of [0, 0.7, 2.4, 4]) {
    const cam = new SpringCamera(phys), feet = { x, y: 50, z };
    cam.yaw = yaw;
    Object.assign(cam.shot, { tilt: -0.3, boom: 1.12, rise: 0.2 }); // as a fight has it
    for (let i = 0; i < 240; i++) cam.update(1 / 60, feet, aspect);
    const out = { ...cam.eye };
    let last = { ...cam.eye }, most = 0, fp = 0;
    for (let i = 0; i < 40; i++) {
      fp = i < 20 ? Math.min(1, fp + 1 / 60 / RULES.drawTime) : Math.max(0, fp - 1 / 60 / RULES.drawTime);
      cam.update(1 / 60, feet, aspect);
      fightLens(cam, phys, feet, aspect, fp, 0);
      const e = cam.eye;
      expect(phys.sweepBall(M.lensRadius - 0.03, e.x, e.y, e.z, 0, 1, 0, 0.01), `${x} ${yaw} ${fp}`).toBeGreaterThan(0);
      most = Math.max(most, Math.hypot(e.x - last.x, e.y - last.y, e.z - last.z));
      last = { ...e };
      if (i === 15) { expect(cam.look.pitch).toBeCloseTo(cam.pitch, 6); expect(e.y).toBeCloseTo(50 + RULES.eyeHeight, 2); expect(Math.hypot(e.x - x, e.z - z)).toBeLessThan(0.01); }
    }
    expect(most).toBeLessThan(1); // of some six metres of boom, at 60 fps
    // (with a wall at the back it had found itself another place, and finds it again)
    for (let i = 0; i < 200; i++) { cam.update(1 / 60, feet, aspect); last = { ...cam.eye }; }
    expect(Math.hypot(last.x - out.x, last.y - out.y, last.z - out.z)).toBeLessThan(0.05);
  }
});
