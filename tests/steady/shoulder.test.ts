import { expect, it } from 'vitest';
import { SteadyLens } from '../../src/actors/steady';

const p = (x: number, y: number, z: number) => ({ x, y, z });
const dt = 1 / 60, thumb = { yaw: 0, pitch: 0 };

it('a grazing probe that alternates across a trim seam cannot rattle a stationary shoulder shot', () => {
  const lens = new SteadyLens(), feet = p(0, 0, 0), hub = p(0, 1.5, 0);
  let worst = 0;
  for (let i = 0; i < 55; i++) {
    const x = lens.eye.x;
    lens.step(dt, p(i % 2 ? .02 : -.02, 1.9, 2.5), 0, 0, feet, hub, hub, thumb, () => 1, true);
    if (i > 12) worst = Math.max(worst, Math.abs(lens.eye.x - x) / dt);
  }
  expect(worst).toBeLessThan(.5);
});

it('a rising fight shot cannot add a cut to the wall pull as the target runs', () => {
  const lens = new SteadyLens();
  let worst = 0;
  for (let i = 0; i < 10; i++) {
    const z = i * .04, feet = p(0, 0, z), hub = p(0, 1.5 + i * .09, z), old = { ...lens.eye };
    lens.step(dt, p(0, 4 - i * .02, z - (i ? .8 : 5)), 0, 0, feet, hub, hub, thumb, () => 1, i > 0);
    if (!i) continue;
    const y = lens.eye.y - old.y, step = lens.eye.z - old.z;
    worst = Math.max(worst, Math.min(Math.hypot(y, step), Math.hypot(y - .09, step - .04)));
  }
  expect(lens.hurried).toBe(true);
  expect(worst).toBeLessThan(.25);
});

it.each([[-1, 30], [1, 30], [-1, 60], [1, 60]])('a reverse pan off the hatch keeps the player on a phone after the boom clears on side %i at %i Hz', (side, hz) => {
  const lens = new SteadyLens(), dt = 1 / hz;
  let yaw = 0, worst = 0;
  for (let i = 0; i < 1.2 * hz; i++) {
    // A short pull under the canopy ends as the camera starts looking
    // back towards the guards at the other end of the moving car.
    const t = i * dt, z = -2.5 * t, arm = i ? 3.84 : 5.35;
    yaw += side * Math.min(3.4, Math.max(0, t - .16) * 14) * dt;
    const eye = p(arm * Math.sin(yaw), 1.9, z + arm * Math.cos(yaw));
    const feet = p(0, 0, z), hub = p(0, 1.6, z);
    lens.step(dt, eye, yaw, 0, feet, hub, hub, thumb, () => 1, t < .12);
    const x = lens.eye.x, dz = lens.eye.z - z, c = Math.cos(lens.yaw), s = Math.sin(lens.yaw);
    const half = (c * dz + s * x) * Math.tan(37 * Math.PI / 180) * 390 / 844;
    worst = Math.max(worst, (Math.abs(c * x - s * dz) + .32) / half);
  }
  expect(worst).toBeLessThan(1);
  expect(lens.hurried).toBe(false);
});
