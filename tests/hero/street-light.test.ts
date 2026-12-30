import { expect, it } from 'vitest';
import { Group, Object3D } from 'three/webgpu';
import { ClothLight, fabricAt, onStreet } from '../../src/hero/cloth-light';

const at = { x: 1, y: 250, z: 114 };
const fish = { at: { x: 2, y: 252, z: 114 }, size: 1, along: { x: 0, y: 0, z: 1 } };
const blue = { ...at, y: 295, power: 1, tint: [.08, .32, 1] as const };
const guest = (x: number) => {
  const body = new Group(), near = new Object3D(), far = new Object3D();
  body.add(near, far);
  body.position.set(x, at.y, at.z);
  body.updateMatrixWorld();
  return { body, near, far };
};

it('lets a lamp light either side of two residents, sharing each sample across both outfits', () => {
  const scene = {}, a = guest(1), b = guest(3);
  let rays = 0;
  const field = new ClothLight(scene, { cast: () => { rays++; return null; } });
  field.draw(.01, at, [fish], [], [blue]);
  const coat = fabricAt(scene, false), old = coat.light.clone();
  rays = 0;
  const left = onStreet(scene, a.near), right = onStreet(scene, b.far);
  expect(left.axis.x).toBeGreaterThan(.6);
  expect(right.axis.x).toBeLessThan(-.6);
  expect(left.light.x).toBeGreaterThan(left.light.y);
  expect(left.burst.z).toBeGreaterThan(left.burst.x);
  expect(onStreet(scene, a.far)).toBe(left);
  expect(onStreet(scene, b.near)).toBe(right);
  expect(rays).toBe(4);
  expect(coat.light).toEqual(old);
  expect(onStreet({}, a.near).light.length()).toBe(0);
  field.cover();
  expect(onStreet(scene, a.near).light.length()).toBe(0);
  expect(onStreet(scene, b.far).burst.length()).toBe(0);
  field.end();
});

it('checks overhead shelter, limits casts and forgets a previous wearer at a cut', () => {
  const scene = {}, a = guest(1);
  let rays = 0;
  const field = new ClothLight(scene, { cast(_x, _y, _z, _dx, _dy, _dz, max) {
    rays++; return max > 8 ? { t: 4 } : null;
  } });
  const wishes = Array.from({ length: 48 }, (_, i) => ({ ...fish.at, x: 2 + i * .04, heat: 1, size: 1 }));
  field.draw(.01, at, [fish], wishes, [blue]);
  rays = 0;
  const first = onStreet(scene, a.near);
  expect(first.light.x).toBeGreaterThan(1);
  expect(first.burst.length()).toBe(0);
  expect(rays).toBeLessThanOrEqual(3);
  for (let i = 0; i < 3; i++) {
    field.draw(.01, at, [fish], wishes, [blue]);
    rays = 0;
    onStreet(scene, a.near);
    expect(rays).toBe(0);
  }
  a.body.position.x = 21;
  a.body.updateMatrixWorld();
  field.draw(.01, at, [fish], [], []);
  expect(onStreet(scene, a.far).light.length()).toBe(0);
  field.end();
  expect(onStreet(scene, a.near).light.length()).toBe(0);
});

it('contracts the pupil only after a visible flash, then recovers slowly across the detail change', () => {
  const scene = {}, a = guest(1), b = guest(1);
  b.body.rotation.y = Math.PI;
  b.body.updateMatrixWorld();
  const field = new ClothLight(scene, { cast: () => null });
  const flash = { ...blue, y: 270, z: 151 };
  const step = (shell = false) => {
    field.draw(.01, at, [], [], shell ? [flash] : []);
    return [onStreet(scene, a.near).axis.w, onStreet(scene, b.near).axis.w] as const;
  };
  step();
  expect(step(true)[0]).toBe(0);
  for (let i = 0; i < 18; i++) expect(step()[0]).toBe(0);
  for (let i = 0; i < 55; i++) step();
  const [peak, away] = step();
  expect(peak).toBeGreaterThan(.45);
  expect(away).toBe(0);
  expect(onStreet(scene, a.far).axis.w).toBe(peak);
  for (let i = 0; i < 57; i++) step();
  const half = step()[0];
  expect(half).toBeLessThan(peak * .9);
  expect(half).toBeGreaterThan(peak * .5);
  for (let i = 0; i < 310; i++) step();
  expect(step()[0]).toBeLessThan(peak * .1);
  field.end();
});
