import { afterAll, beforeAll, expect, test } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { SpringCamera } from '../../src/actors/camera';
import { G_VEIL, G_WORLD, type Physics } from '../../src/core/physics';
import { PLAN } from '../../src/districts/dragon-gate/plan';
import { shapes } from '../../src/districts/dragon-gate/shapes';
import { Green } from '../../src/look/green/green';
import { Shape } from '../../src/look/parts/shape';
import { yard } from '../move/hands';

let phys: Physics;
let canvas: Mesh;
let low = Infinity, high = -Infinity;
beforeAll(async () => {
  const { look } = shapes({ phone: true });
  const s = look.shapes[PLAN.id];
  if (!(s instanceof Shape)) throw Error('missing square');
  if (!(look.awnings instanceof Green)) throw Error('missing awnings');
  canvas = new Mesh(look.awnings.build(), new MeshBasicMaterial({ side: DoubleSide }));
  // The long steel tie across the tea shop. Exclude the sheet and wall
  // triangles by asking for a diagonal contained within the tube width.
  s.each((a, b, c) => {
    if (Math.abs(a[2] - 93.55) > .016 || Math.abs(b[2] - 93.55) > .016 || Math.abs(c[2] - 93.55) > .016) return;
    const x = Math.min(a[0], b[0], c[0]), u = Math.max(a[0], b[0], c[0]);
    if (x < -10.5 || u > -9.14 || u - x < .8) return;
    const lo = Math.min(a[1], b[1], c[1]), hi = Math.max(a[1], b[1], c[1]);
    if (lo < 252 || hi > 253.6 || hi - lo < .3) return;
    low = Math.min(low, lo); high = Math.max(high, hi);
  });
  phys = (await yard([], { veils: [...(look.lens ?? [])] })).phys;
  phys.step();
});
afterAll(() => {
  canvas.geometry.dispose();
  if (canvas.material instanceof MeshBasicMaterial) canvas.material.dispose();
  phys.world.free();
});

test('the angled stall leaves the slow approach to Night Market in view', () => {
  // Touch walk from the square, z 90.80. The free corner of the cloth
  // covered his hat, then the rest of him as the lens reached x 7.2.
  const ray = new Raycaster();
  const hits: number[] = [];
  const to = new Vector3();
  for (let x = 6.2; x < 7.9; x += .08) {
    ray.ray.origin.set(x, 252.38, 90.73);
    for (const high of [1, 1.7, 1.92]) {
      to.set(x + 5.2, 250.03 + high, 90.8);
      ray.far = to.distanceTo(ray.ray.origin);
      ray.ray.direction.subVectors(to, ray.ray.origin).normalize();
      if (ray.intersectObject(canvas, false).length) hits.push(+x.toFixed(2));
    }
  }
  expect(hits).toEqual([]);
});

test('the steel tie remains, mounted from the high wall down to the tin', () => {
  expect(low).toBeGreaterThan(252.5);
  expect(low).toBeLessThan(252.7);
  expect(high).toBeGreaterThan(253.15);
});

test.each([30, 60])('the portrait lens clears the tea shop strut at %i fps without losing him', (fps) => {
  const c = new SpringCamera(phys);
  c.pitch = -.1;
  let highest = 0, shortest = Infinity;
  const feet = { x: -10.2544, y: 250.03, z: 104 };
  for (; feet.z > 86; feet.z -= 6.3 / fps) {
    c.update(1 / fps, feet, 402 / 874, { facing: Math.PI, speed: 6.3, onFoot: true }, { x: 0, y: 1 });
    if (feet.z > 94) continue;
    const { x, y, z } = c.eye;
    if (Math.abs(z - 93.55) < .35) highest = Math.max(highest, y);
    shortest = Math.min(shortest, Math.hypot(x - feet.x, z - feet.z));
    expect(c.heroShown).toBe(true);
  }
  expect(highest).toBeGreaterThan(251);
  expect(highest).toBeLessThan(low - .2);
  expect(shortest).toBeGreaterThan(4.2);
});

test('the reverse pan at the top of Night Market stair looks under the roof', () => {
  // The uncaught lens was at (14.20, 254.36, 87.34), on the far side of the tin.
  const feet = { x: 11.17, y: 250.02, z: 90.8 };
  const c = new SpringCamera(phys);
  c.yaw = 8.71;
  c.pitch = -.52;
  for (let i = 0; i < 60; i++) c.update(1 / 30, feet, 402 / 874);
  expect(c.eye.y).toBeLessThan(253.78);
  expect(c.eye.y).toBeGreaterThan(252);
  expect(c.heroShown).toBe(true);
  expect(phys.cast(14.2, 254.36, 87.34, 0, -1, 0, 1, G_WORLD)).toBeNull();
});

test.each([1 / 30, .06])('the opening frame of a quick turn also clears the roof at %f seconds', (dt) => {
  const feet = { x: 11.06, y: 250.02, z: 90.8 };
  const c = new SpringCamera(phys);
  c.yaw = 7.88;
  c.pitch = -.05;
  for (let i = 0; i < 60; i++) c.update(1 / 30, feet, 402 / 874);
  // One portrait swipe from the upper landing. It changed yaw and pitch
  // together, putting the spring briefly across the fascia.
  c.turn(-.83, .47);
  c.update(dt, feet, 402 / 874);
  expect(c.behind).toBe(true);
  for (const up of [.9, 1.5, 1.65]) {
    const p = { ...feet, y: feet.y + up }, b = c.begins(p);
    const x = b.x - p.x, y = b.y - p.y, z = b.z - p.z, d = Math.hypot(x, y, z);
    expect(phys.cast(p.x, p.y, p.z, x / d, y / d, z / d, d, G_VEIL)?.t).toBeUndefined();
  }
});
