import { Scene } from 'three/webgpu';
import { expect, it } from 'vitest';
import { movingShelter } from '../../../src/look/light/moving-shelter';
import { CABLE_CAR, HATCH } from '../../../src/move/cars';

it('the canopy catches drops along their path relative to a moving rider', () => {
  const rain = movingShelter(new Scene());
  const rim = { x: 1, y: 256.7, z: 112 }, still = { x: 0, y: 0, z: 0 };
  const below = { ...rim, y: rim.y - 2 };
  rain.canopy(rim, .86, still);
  expect(rain.covers(below)).toBe(true);
  expect(rain.covers({ ...below, x: 1.88 })).toBe(false);
  expect(rain.covers({ ...below, x: 1.88 }, .09)).toBe(true);
  expect(rain.covers({ ...rim, y: rim.y + .02 })).toBe(false);
  expect(rain.covers({ ...below, y: 211 })).toBe(false);
  // His wake trails behind as he crosses. Closing the cable car's doors
  // cannot remove it. The roof probe itself ignores its own umbrella.
  rain.canopy(rim, .86, { x: 11, y: 0, z: 0 });
  rain.clear();
  expect(rain.covers(below)).toBe(false);
  const wake = { ...below, x: -1 };
  expect(rain.covers(wake)).toBe(true);
  expect(rain.covers(wake, 0, 0, false)).toBe(false);
  rain.canopy(rim, .86, { x: 11, y: 15, z: 0 });
  expect(rain.covers(wake)).toBe(false);
  rain.canopy(rim, .86, { x: 0, y: -20, z: 0 });
  expect(rain.covers(below)).toBe(false);
  rain.canopy(rim, 0, still);
  expect(rain.covers(below)).toBe(false);
});

it('carries the roof with the car without waiting for another static rain map', () => {
  const scene = new Scene(), rain = movingShelter(scene), at = { x: -8.9, y: 249, z: 66.4 };
  const passenger = { ...at, y: at.y + 1.7 };
  expect(rain.covers(passenger)).toBe(false);
  rain.set(0, at, CABLE_CAR);
  expect(movingShelter(scene).covers(passenger)).toBe(true);
  expect(movingShelter(new Scene()).covers(passenger)).toBe(false);
  expect(rain.covers({ ...passenger, x: at.x + CABLE_CAR.hx + .01 })).toBe(false);
  expect(rain.covers({ ...passenger, y: at.y + CABLE_CAR.roof + .01 })).toBe(false);
  expect(rain.covers({ ...passenger, y: at.y - .2 })).toBe(false);
  rain.set(0, { ...at, z: 28 }, CABLE_CAR);
  expect(rain.covers(passenger)).toBe(false);
  expect(rain.covers({ ...passenger, z: 29 })).toBe(true);
});

it('admits driven rain through an open skylight and keeps the other carriage dry', () => {
  const rain = movingShelter(new Scene()), at = { x: 0, y: 250, z: 33 };
  const below = { x: at.x, y: at.y + .1, z: at.z + HATCH.z };
  rain.set(0, at, CABLE_CAR, HATCH);
  rain.set(1, { ...at, x: 12 }, CABLE_CAR);
  expect(rain.covers(below)).toBe(false);
  expect(rain.covers({ ...below, x: .91 })).toBe(true);
  expect(rain.covers({ ...below, x: .91 }, .21, 0)).toBe(false);
  expect(rain.covers({ ...below, x: 12 })).toBe(true);
  rain.set(0, at, CABLE_CAR);
  expect(rain.covers(below)).toBe(true);
  rain.clear();
  expect(rain.covers(below)).toBe(false);
  expect(rain.covers({ ...below, x: 12 })).toBe(false);
});
