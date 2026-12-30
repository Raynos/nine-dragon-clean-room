import { Group, Scene, Vector3, Vector4 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Cane, HAT, WHOLE, cutAt, drops } from '../../../src/faces/hat';
import { CanopyRim } from '../../../src/look/light/canopy-rim';
import { CanopySpray } from '../../../src/look/light/canopy-spray';

const today = { wet: { value: 0 }, drops: { value: 0 } };

function rig(hz: number, cut = false) {
  const frame = new Group(), cap = new Cane(0, frame);
  cap.shape = cut ? HAT : WHOLE;
  cap.beads.push(drops(HAT), drops(WHOLE));
  const shower = new CanopySpray({ beads() {} }), rim = new CanopyRim(new Scene());
  const air = new Vector3(), eye = new Vector3(), water = new Vector4();
  const dt = 1 / hz;
  frame.position.y = 2;
  shower.brim.source = cap;
  let hits = 0;
  shower.hit = () => { hits++; };
  function draw(rain: number) {
    water.set(rain ? 1 : .2, rain ? 1 : .1, rain, water.w + dt);
    cap.rain(water, water, today, true);
    eye.copy(frame.position); eye.z += 2;
    shower.draw(eye, dt, rim, 0, air);
    expect(hits).toBe(0);
    return shower.drops.filter(d => d.age === 0 && d.tip < -1);
  }
  return { frame, shower, cap, air, draw, dt };
}

it.each([20, 60, 120])('sheds from the moving cut rim, with its velocity and without a canopy sound at %i Hz', hz => {
  const { frame, shower, cap, draw, dt } = rig(hz, true);
  let count = 0, near = 0, far = 0;
  frame.rotation.x = .3;
  for (let i = 0; i < 5 * hz; i++) {
    frame.position.x += dt * 3;
    for (const drop of draw(1)) {
      const p = frame.worldToLocal(drop.pos.clone());
      expect(Math.hypot(p.x, p.z)).toBeCloseTo(HAT.radius, 4);
      expect(cutAt(HAT, Math.atan2(p.x, p.z))).toBe(0);
      expect(p.y).toBeLessThan(-.005);
      expect(drop.vel.x).toBeGreaterThan(2.3);
      expect(drop.vel.x).toBeLessThan(3.7);
      if (p.z > .04) near++; else if (p.z < -.04) far++;
      count++;
    }
  }
  expect(count).toBeGreaterThan(41);
  expect(count).toBeLessThan(160);
  expect(near).toBeGreaterThan(far * 1.4);
  expect(cap.beads[0].instanceMatrix.version).toBeGreaterThan(2);
  expect(shower.mesh.geometry.instanceCount).toBeGreaterThan(0);
  expect(shower.stored).toBe(0);
  for (let i = 0; i < hz * 2; i++) draw(0);
  expect(shower.mesh.visible).toBe(false);
  shower.dispose();
});

it('keeps a fallen bead in the world, sheds no more under cover and carries no speed through a cut', () => {
  const { frame, shower, draw } = rig(30);
  for (let i = 0; i < 120; i++) draw(1);
  const old = shower.drops.find(d => d.age < .12)!;
  const before = old.pos.clone();
  frame.position.set(-40, 201, 10);
  draw(0);
  expect(old.pos.distanceTo(before)).toBeLessThan(.14);
  expect(old.pos.y).toBeLessThan(before.y);
  for (let i = 0; i < 80; i++) {
    expect(draw(0)).toHaveLength(0);
    expect(shower.brim.velocity.length()).toBeLessThan(.01);
  }
  expect(shower.count).toBe(0);
  shower.dispose();
});
