import { expect, it } from 'vitest';
import { angDiff } from '../../src/core/rng';
import type { Physics } from '../../src/core/physics';
import { kiteView, swallowView } from '../../src/zone/neighbourhood/dragon-gate/approach';
import { peg } from '../../src/zone/neighbourhood/dragon-gate/kite-stall';
import { fall, FireSky, G } from '../../src/districts/dragon-gate/festival-sky';

const clear: Pick<Physics, 'sweepBall'> = { sweepBall: (_r, _x, _y, _z, _dx, _dy, _dz, max) => max };
const home = (phone: boolean) => ({
  eye: phone ? { x: -11.96, y: 254.41, z: 117.05 } : { x: -11.36, y: 253.78, z: 116.06 },
  look: { yaw: 6.30, pitch: -.48 }, fov: phone ? 74 : 52, roll: -.021, near: .11, heroShown: true,
});

it.each([false, true])('shows the two silks, clears the roof, tracks the two bursts and settles back on the live lens, phone %s', phone => {
  const cam = home(phone), aspect = phone ? 402 / 874 : 1.6;
  const shot = kiteView(cam, clear, aspect, 'pair')!;
  expect(shot).toBeTruthy();
  let prev = shot.at(0);
  expect(prev.eye).toEqual(cam.eye);
  expect(prev.look).toEqual(cam.look);
  for (let i = 1; i <= shot.secs * 60 + 1; i++) {
    cam.eye.z += .0003;
    const frame = shot.at(i / 60);
    const { x, y, z } = frame.eye;
    expect(Math.hypot(x - prev.eye.x, y - prev.eye.y, z - prev.eye.z)).toBeLessThan(.223);
    expect(Math.abs(angDiff(prev.look.yaw, frame.look.yaw))).toBeLessThan(.049);
    expect(Math.abs(prev.look.pitch - frame.look.pitch)).toBeLessThan(.024);
    if (y > 255) expect(x).toBeLessThan(-9.84);
    prev = frame;
  }
  expect(prev.eye).toEqual(cam.eye);
  expect(prev.look).toEqual(cam.look);
  expect(prev.fov).toBe(cam.fov);
  expect(prev.hero).toBe(cam.heroShown);
  const seen = (t: number, x: number, y: number, z: number) => {
    const { eye, look, fov } = shot.at(t);
    const half = fov * Math.PI / 360;
    expect(Math.abs(angDiff(look.yaw, Math.atan2(eye.x - x, eye.z - z)))).toBeLessThan(Math.atan(aspect * Math.tan(half)) * .88);
    expect(Math.abs(look.pitch - Math.atan2(y - eye.y, Math.hypot(x - eye.x, z - eye.z)))).toBeLessThan(half * .88);
  };
  for (const { at } of Object.values(peg)) seen(1.31, at.x, at.y - .42, at.z);
  seen(3.93, -38, 278, 94);
  seen(4.58, -50, 275, 112);
  const sky = shot.at(3.93);
  expect(sky.eye.y).toBeGreaterThan(273.5);
  expect(sky.eye.z).toBeCloseTo(114);
  expect(sky.look.pitch).toBeGreaterThan(.05);
  expect(sky.look.pitch).toBeLessThan(.11);
  if (!phone) expect(sky.fov).toBe(48);
});

it.each([9/21, 402/874, 3/4, 1, 4/3, 1.6].flatMap(aspect => [{ aspect, still: true }, { aspect, still: false }]))('holds both wing tips inside an aspect ratio of $aspect, still $still', ({ aspect, still }) => {
  const sky = new FireSky(aspect < 1);
  sky.both();
  const shot = kiteView(home(aspect < 1), clear, aspect, 'pair')!;
  let left = 0, right = 0;
  for (let i = 0; i < 70; i++) {
    const at = 3.85 + i/60;
    const { eye, look, fov } = still ? swallowView(aspect) : shot.at(at);
    const plane = aspect * Math.tan(fov * Math.PI / 360);
    for (const bird of [sky.shells[2]!, sky.shells[5]!]) {
      for (const star of bird.stars) {
        const t = at + bird.age - star.start;
        if (t <= 0 || t > star.life) continue;
        const d = fall(t,star.drag), w = t - d;
        const x = bird.x + star.vx*d + w*.81 - eye.x;
        const y = bird.y + star.vy*d - G/star.drag*w - eye.y;
        const z = bird.z + star.vz*d - eye.z;
        const ahead = -x*Math.sin(look.yaw) - z*Math.cos(look.yaw);
        const depth = ahead*Math.cos(look.pitch) + y*Math.sin(look.pitch);
        const side = (x*Math.cos(look.yaw)-z*Math.sin(look.yaw)) / (plane*depth);
        right = Math.max(right,side);
        left = Math.min(left,side);
      }
    }
  }
  expect(right).toBeLessThan(.953);
  expect(left).toBeGreaterThan(-.953);
  expect(right-left).toBeGreaterThan(1.47);
});

it.each(['red', 'jade'] as const)('finds the %s kite in the centre of the narrow portrait frame, with space for the wings', colour => {
  const aspect = 402 / 874;
  const shot = kiteView(home(true), clear, aspect, colour)!;
  const { eye, look, fov } = shot.at(1.5);
  const at = peg[colour].at;
  const side = (z: number) => Math.tan(angDiff(look.yaw, Math.atan2(eye.x - at.x, eye.z - z))) / (aspect * Math.tan(fov * Math.PI / 360));
  expect(Math.abs(side(at.z))).toBeLessThan(.09);
  for (const wing of [-.65, .65]) expect(Math.abs(side(at.z + wing))).toBeLessThan(.85);
  expect(Math.abs(side(at.z + .65) - side(at.z - .65))).toBeGreaterThan(.98);
  expect(eye.x).toBeLessThan(-10.80);
});

it('does not climb for the first delivery or through an overhang, and stays home if the way to the stall is blocked', () => {
  const roof: typeof clear = { sweepBall: (_r, _x, _y, _z, _dx, dy, _dz, max) => dy > .98 ? .25 : max };
  const blocked = { sweepBall: () => 0 };
  expect(kiteView(home(false), clear, 1.6, 'red')!.secs).toBeLessThan(4);
  expect(kiteView(home(false), roof, 1.6, 'pair')!.secs).toBeLessThan(4);
  expect(kiteView(home(false), blocked, 1.6, 'pair')).toBeNull();
});
