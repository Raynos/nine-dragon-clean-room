import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Near } from '../../src/look/light/near';
import { TEXELS } from '../../src/look/light/round';

const eye = new Vector3(0, 252, 0);
const light = () => new Near(new Float32Array([
  -3, 254, 0, 10, 25, 25, 25, 0, // above the fruit stall
   2, 254, 0, 10, 50, 50, 50, 0, // behind a wall
   0, 248, 0, 10, 50, 50, 50, 0, // on the floor below
   0, 254, 5,  3, 50, 50, 50, 0, // too far
]), () => {});

function onFloor(l: Near, x = 0): number[][] {
  const a: number[][] = [];
  l.onFloor(x, 250, 0, (dx, h, dz, e) => { a.push([dx, h, dz, e]); });
  return a;
}

it('gives the soles the same light as the floor, with incidence, falloff, visibility and the live circuit', () => {
  const l = light(), follow = (power: number) => l.follow(eye, .5, Float32Array.of(power));
  follow(1);
  expect(onFloor(l)).toEqual([]);
  for (const n of [0, 1, 2, 3]) l.saw(n, new Float32Array(TEXELS).fill(n === 1 ? .5 : 10));
  follow(1);
  const full = .8 * (1 - .25 ** 2) ** 2;
  expect(onFloor(l)).toEqual([[3, 4, 0, expect.closeTo(full)]]);
  expect(onFloor(l, 112)).toEqual([]);
  follow(.2);
  expect(onFloor(l)[0][3]).toBeCloseTo(full * .2);
  l.tint(0, 25, 0, 0);
  follow(1);
  expect(onFloor(l)[0][3]).toBeCloseTo(full * .2126, 5);
  follow(0);
  expect(onFloor(l)).toEqual([]);
  l.dispose();
});

it('follows a carried lamp across cells, including its own shade, and forgets it on removal', () => {
  const l = light(), follow = () => l.follow(eye, .5, Float32Array.of(1));
  follow();
  l.shade(0, new Float32Array(TEXELS).fill(20));
  l.move(0, 5, 254, -2); follow();
  expect(onFloor(l)[0].slice(0, 3)).toEqual([-5, 4, 2]);
  l.shade(0, new Float32Array(TEXELS).fill(2));
  expect(onFloor(l)).toEqual([]);
  l.shade(0, new Float32Array(TEXELS).fill(20)); follow();
  expect(onFloor(l)).toHaveLength(1);
  l.set(new Float32Array()); follow();
  expect(onFloor(l)).toEqual([]);
  l.dispose();
});

it('does not ask the city to raycast a moving cabin when its own walls already supply the shade', () => {
  const asks: number[] = [];
  const lamps = new Float32Array([0, 251.4, 0, 8, 1, 1, 1, 0, 1, 251.4, 0, 8, 1, 1, 1, 0]);
  const p = Float32Array.of(1), view = eye.clone(), map = new Float32Array(TEXELS).fill(6);
  const l = new Near(lamps, list => { asks.push(...list); });
  l.shade(0, map, true);
  l.follow(view, 1 / 30, p);
  expect(asks).toEqual([1]); // ordinary street lamp
  asks.length = 0;
  for (let i = 0; i < 180; i++) {
    view.z = i / 12;
    l.move(0, 0, 251.4, view.z);
    l.follow(view, 1 / 30, p);
    if (i === 90) l.forget([-4, 240, -4, 4, 260, 20]);
  }
  expect(asks).toEqual([1]);
  asks.length = 0; l.shade(0, null);
  expect(asks).toEqual([0]);
  l.dispose();
});
