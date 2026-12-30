import { expect, it } from 'vitest';
// @ts-expect-error plain JavaScript
import { outline } from '../../tools/look/outline.mjs';

// @ts-expect-error plain JavaScript
import { lamp } from '../../tools/look/lamp.mjs';

it('lets a raised arm block light on a sleeve while its own edge catches the bulb', () => {
  const side = 41, half = 20, at = (x: number,y: number) => y*side + x;
  const depth = new Float32Array(side*side).fill(-Infinity), light = new Uint8Array(depth.length);
  for (let x = 7; x <= 33; x++) for (let y = 0; y < side; y++) {
    depth[at(x,y)] = x === 33 ? 10 : 0;
    light[at(x,y)] = 45;
  }
  lamp(depth,light,side,120);
  expect(light[at(half,half)]).toBe(45);
  expect(light[at(32,half)]).toBe(45);
  expect(light[at(33,half)]).toBeGreaterThan(light[at(7,half)]);
  expect(light[at(7,half)]).toBeGreaterThan(100);
  expect(light[at(34,half)]).toBe(0);
});

it('places the contour halfway between a sleeve and the lamp even at a sub-pixel shift', () => {
  const mask = (edge: number) => Uint8Array.from({length: 19*12},(_,i) => i%19 >= edge ? 100 : 0);
  const a = outline(mask(7),19,4), b = outline(mask(11),19,4);
  expect(a[0]).toBe(0);
  expect(a[6]).toBeLessThan(128);
  expect(a[7]).toBeGreaterThan(128);
  expect(a[6]+a[7]).toBe(255);
  expect(a[15]).toBe(255);
  // At half-time the single transition should also lie halfway.
  const shifted = Array.from({length:19},(_,i) => (a[i]+b[i])/2);
  expect(shifted[8]).toBeLessThan(127);
  expect(shifted[9]).toBeGreaterThan(128);
  expect(shifted[8]+shifted[9]).toBe(255);
  expect(shifted).toEqual(shifted.slice().sort((x,y) => x-y));
});

it('wraps a thin wrist on all sides without leaking horizontally into another scanline', () => {
  const mask = new Uint8Array(11*11);
  mask[60] = 217;
  const d = outline(mask,11,4);
  expect(d[60]).toBeGreaterThan(127);
  expect(d[61]).toBe(d[59]);
  expect(d[61]).toBe(d[49]);
  expect(d[61]).toBeGreaterThan(d[48]);
  expect(d[71]).toBe(d[49]);
  mask.fill(0);
  mask[10] = 1;
  expect(outline(mask,11,4)[11]).toBe(0);
  expect(outline(new Uint8Array(16),4,3)).toEqual(new Uint8Array(16));
});
