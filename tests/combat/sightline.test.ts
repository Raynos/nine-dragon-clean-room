import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { Framing } from '../../src/combat/framing';
import type { Vec } from '../../src/core/hook';
import { ring } from './ring';

function covered(eye: Vec, feet: Vec, guard: Vec): boolean {
  const dx = feet.x - eye.x, dz = feet.z - eye.z;
  const t = ((guard.x - eye.x) * dx + (guard.z - eye.z) * dz) / (dx * dx + dz * dz);
  const y = eye.y + t * (feet.y + 1.14 - eye.y) - guard.y;
  return t > 0 && t < 1 && y > .28 && y < 1.75 && Math.hypot(eye.x + t * dx - guard.x, eye.z + t * dz - guard.z) < .32;
}

async function stage(z: number) {
  const r = await ring(), [foe] = r.face(['cleaver_boy'], 2.5);
  const guard = r.fight.spawn('cleaver_boy', 1, { x: .15, y: r.hero.pos.y, z });
  guard.wake();
  guard.hold(Infinity);
  guard.hidden = true; // hidden from targeting and the HUD, still physically on the roof
  const cam = new SpringCamera(r.fight.phys), framing = new Framing(cam, r.fight);
  const step = () => {
    framing.update(1 / 30, r.hero.pos, 16 / 9);
    cam.update(1 / 30, r.hero.pos, 16 / 9);
  };
  return { cam, step, framing, foe, hero: r.hero, guard };
}

it('never counts the same man as both targets as the first attacker comes into view', async () => {
  const { step, framing, foe } = await stage(.94);
  step();
  expect(framing.foe).toBe(foe);
  expect(framing.also).toBeNull();
});

it.each([.94, -1.43])('keeps a reserve at z %f from screening either fighter without hunting back and forth', async z => {
  const { cam, step, hero, foe, guard } = await stage(z);
  for (let i = 0; i < 54; i++) step();
  const yaw = cam.yaw;
  for (let i = 0; i < 48; i++) {
    step();
    expect(covered(cam.eye, hero.pos, guard.pos), 'hero').toBe(false);
    expect(covered(cam.eye, foe.pos, guard.pos), 'guard under attack').toBe(false);
    expect(Math.abs(cam.yaw - yaw)).toBeLessThan(.03);
  }
});

it('leaves a deliberate player pan alone even when passing the reserve', async () => {
  const { cam, step } = await stage(.94);
  for (let i = 1; i <= 60; i++) {
    cam.turn(.004, 0);
    step();
    expect(cam.yaw).toBeCloseTo(-.004 * i, 6);
  }
});

it.each([[16 / 9, 1], [390 / 844, 1], [16 / 9, -1], [390 / 844, -1]])('keeps the finishing throw and next attacker readable at a roof corner (%f, side %i)', async (aspect, side) => {
  const { cam, framing, hero, foe, guard } = await stage(1.45);
  // The last pair on the moving roof. One flies left over the rail as
  // his partner runs in from the right between the lens and the player.
  cam.yaw = .8 * side;
  cam.pitch = .05;
  const dt = 1 / 30, roof = { boom: .74, rise: -.2 };
  const picture = () => {
    framing.update(dt, hero.pos, aspect, roof);
    const old = { ...cam.shot };
    cam.shot.boom *= roof.boom;
    cam.shot.rise += roof.rise;
    cam.shot.tilt = Math.max(cam.shot.tilt, -.2 - cam.pitch);
    cam.update(dt, hero.pos, aspect);
    Object.assign(cam.shot, old);
  };
  Object.assign(foe.pos, { x: -.51 * side, z: -1.14 });
  guard.pos.x = 2.44 * side;
  for (let i = 0; i < 24; i++) picture();
  let hidden = 0, blocked = 0, turning = 0, off = 0;
  for (let frame = 0; frame < 54; frame++) {
    const t = frame * dt, now = cam.yaw, k = Math.max(0, Math.min(1, (t - .08) / .72));
    foe.pos.x = (-.51 - 4.72 * Math.min(t, .7)) * side;
    foe.pos.y = hero.pos.y + 1.36 * Math.sin(Math.PI * Math.min(1, t / .59));
    guard.pos.x = (2.44 - .92 * k) * side;
    guard.pos.z = 1.45 - 1.54 * k;
    guard.vel.x = k > 0 && k < 1 ? -1.28 * side : 0;
    guard.vel.z = k > 0 && k < 1 ? -2.14 : 0;
    if (frame === 20) { foe.hold(Infinity); guard.hold(0); guard.hidden = false; }
    picture();
    turning += Math.abs(cam.yaw - now);
    if (covered(cam.eye, hero.pos, guard.pos)) hidden++;
    if (frame < 18 && covered(cam.eye, foe.pos, guard.pos)) blocked++;
    if (frame > 30) {
      const dx = guard.pos.x - cam.eye.x, dz = guard.pos.z - cam.eye.z;
      const nx = Math.cos(cam.look.yaw) * dx - Math.sin(cam.look.yaw) * dz;
      const dy = guard.pos.y + 1.14 - cam.eye.y, flat = -Math.sin(cam.look.yaw) * dx - Math.cos(cam.look.yaw) * dz;
      const nz = flat * Math.cos(cam.look.pitch) + dy * Math.sin(cam.look.pitch);
      const ny = dy * Math.cos(cam.look.pitch) - flat * Math.sin(cam.look.pitch);
      const half = nz * Math.tan(cam.fov * Math.PI / 360) * .94;
      if (Math.abs(nx) > half * aspect || Math.abs(ny) > half) off++;
    }
  }
  expect(hidden).toBeLessThanOrEqual(4);
  expect(blocked).toBeLessThanOrEqual(3);
  expect(off).toBe(0);
  expect(turning).toBeLessThan(Math.PI * 1.18);
});

it('looks past the next guard while the two attackers are between waves without turning the player', async () => {
  const { cam, framing, hero, foe, guard } = await stage(2.65);
  foe.hold(Infinity);
  foe.hidden = true;
  guard.pos.x = hero.pos.x + .5;
  cam.pitch = .06;
  // The low roof shot after the previous target falls.
  const picture = () => {
    framing.update(1 / 30, hero.pos, 16 / 9);
    cam.shot.boom *= .74;
    cam.shot.rise -= .2;
    cam.shot.tilt = Math.max(cam.shot.tilt, -.2 - cam.pitch);
    cam.update(1 / 30, hero.pos, 16 / 9);
  };
  for (let i = 0; i < 30; i++) picture();
  expect(framing.foe).toBeNull();
  expect(covered(cam.eye, hero.pos, guard.pos)).toBe(false);
  expect(cam.yaw).toBeCloseTo(0, 5);
  const above = cam.eye.y;
  guard.pos.x += 3;
  for (let i = 0; i < 100; i++) picture();
  expect(cam.eye.y).toBeLessThan(above - .45);
  expect(cam.pitch).toBeCloseTo(.06, 5);
});
