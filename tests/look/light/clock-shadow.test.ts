import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { HourLight } from '../../../src/look/light/hour-light';
import { hourAt, sunOf } from '../../../src/look/light/hours';
import type { CityLight } from '../../../src/look/light/light';

function street(size = 2048) {
  const color = () => ({ value: new THREE.Color() }), light = {
    thrown: {}, round: color(), sky: color(), ground: color(), grids: { lift: {} }, fill: {},
    lift: { value: new THREE.Vector2() }, daylight() {}, again() {}, sun: sunOf(hourAt(20)),
  } as unknown as CityLight;
  const hours = new HourLight(new THREE.Scene(), light, null, size), eye = new THREE.Vector3(-10, 250, 120);
  const frame = (clock: number) => {
    hours.sun.shadow.needsUpdate = false;
    hours.set(clock); hours.follow(eye); return hours.sun.shadow.needsUpdate;
  };
  return { hours, eye, frame };
}

it('changes the sky every clock tick and only redraws the shadow after the light has moved a texel nearby', () => {
  const { hours, frame } = street();
  expect(frame(17)).toBe(true);
  const start = hours.sun.position.clone(), colour = (hours.colour.value as THREE.Color).clone();
  expect(frame(17.001)).toBe(false);
  expect(hours.sun.position.equals(start)).toBe(true);
  expect((hours.colour.value as THREE.Color).equals(colour)).toBe(false);
  // Compare against the last map. No single step is large enough to be seen, but their sum is.
  const drawn = Array.from({ length: 25 }, (_, n) => frame(17.002 + n * .001));
  expect(drawn).toContain(true); expect(drawn).toContain(false);
  expect(hours.sun.position.equals(start)).toBe(false);
});

it('catches an eight-metre move, leaving a room and dawn even when the clock is nearly still', () => {
  const { hours, eye, frame } = street(1024);
  expect(frame(17)).toBe(true); eye.z -= 8;
  expect(frame(17.001)).toBe(true);
  hours.own([.4, .8, .1]); hours.own(null);
  expect(frame(17.001)).toBe(true);
  expect(frame(20)).toBe(false);
  expect(frame(6)).toBe(true);
});
