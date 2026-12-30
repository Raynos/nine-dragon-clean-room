import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { G_VEIL, G_WORLD, Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { POSTS } from '../../src/districts/stair-below-red-door/plan';
import { shapes } from '../../src/districts/stair-below-red-door/shapes';

it('the tall lamps on every Red Door gallery meet the lens at their painted iron posts only', async () => {
  const { look } = shapes({ phone: true }), phys = await Physics.create();
  const feet = { x: 123.31684, y: 124.02776, z: 37.66614 };
  new Place(phys, { solids: [], veils: [...(look.lens ?? [])], anchors: [], updrafts: [], labels: [], spawn: feet });
  phys.step();
  for (const [x, y, z] of POSTS) {
    expect(phys.holds(.025, { x, y: y + 3.2, z }, G_VEIL), [x, y, z].join(' ')).toBe(true);
    expect(phys.holds(.025, { x, y: y + 3.2, z }, G_WORLD)).toBe(false);
  }
  const cam = new SpringCamera(phys);
  cam.yaw = -.86;
  cam.pitch = -.45;
  for (let i = 0; i < 30; i++) cam.update(1 / 30, feet, 402 / 874);
  expect(cam.arm).toBeGreaterThan(2.4);
  expect(cam.arm).toBeLessThan(3.6);
  expect(cam.heroShown).toBe(true);
  expect(cam.look.yaw).toBeCloseTo(-.86, 2);
  cam.turn(.37, 0);
  for (let i = 0; i < 75; i++) cam.update(1 / 30, feet, 402 / 874);
  expect(cam.arm).toBeGreaterThan(5);
  phys.world.free();
});
