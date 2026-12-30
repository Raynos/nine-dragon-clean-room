import { expect, it } from 'vitest';
import { approach } from '../../src/zone/neighbourhood/dragon-gate/approach';
import { angDiff } from '../../src/core/rng';
import { finds } from '../../src/districts/dragon-gate/finds';
import { followWishes } from '../../src/zone/neighbourhood/dragon-gate/show';

const at = finds.views.find(v => v.id === 'opening')!.on!.at;
const post = { x: -9.65, y: 251.58, z: 117.6 };
const gap = (a: typeof post, b: typeof post) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const camera = (portrait: boolean) => ({
  eye: portrait ? { x: -10.3, y: 252.27, z: 123.62 } : { x: -9.68, y: 251.97, z: 122.6 },
  look: { yaw: Math.PI * 2, pitch: -.1 }, fov: portrait ? 74 : 52, roll: .012, near: .1, heroShown: true,
});

it.each([false, true])('steps over the rail and settles back into the moving player camera, portrait %s', portrait => {
  const home = camera(portrait);
  const shot = approach(home, { sweepBall: (_r, _x, _y, _z, _dx, _dy, _dz, max) => max });
  let prev = shot(at, 0);
  expect(prev.eye).toEqual(home.eye);
  expect(prev.look).toEqual(home.look);
  let down = 0, up = 0;
  for (let n = 1; n <= 300; n++) {
    home.eye.z += .0006;
    const a = shot(at, n / 60);
    expect(gap(a.eye, prev.eye)).toBeLessThan(.176);
    expect(gap(a.eye, post)).toBeGreaterThan(.67);
    expect(Math.abs(angDiff(prev.look.yaw, a.look.yaw))).toBeLessThan(.047);
    expect(Math.abs(prev.look.pitch - a.look.pitch)).toBeLessThan(.034);
    expect(Math.abs(prev.fov - a.fov)).toBeLessThan(.66);
    up = Math.max(up, a.look.pitch); down = Math.min(down, a.look.pitch);
    prev = a;
  }
  expect(down).toBeLessThan(-.59); expect(up).toBeGreaterThan(.23);
  expect(prev.eye).toEqual(home.eye);
  expect(prev.look).toEqual(home.look);
  expect(prev.fov).toBe(home.fov);
  expect(prev.roll).toBe(home.roll);
  expect(prev.hero).toBe(true);
});

it('keeps the ordinary telescope cut if every connecting path is blocked', () => {
  const shot = approach(camera(false), { sweepBall: () => 0 });
  for (const t of [0, .19, 1.2, 3.8, 4.8]) expect(shot(at, t)).toEqual(followWishes(at, t));
});
