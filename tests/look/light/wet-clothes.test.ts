import { Scene } from 'three/webgpu';
import { expect, it } from 'vitest';
import { WEATHER } from '../../../src/look/light/storm';
import { movingShelter } from '../../../src/look/light/moving-shelter';
import { WetClothes, wornIn } from '../../../src/look/light/wet-clothes';

const ground = { x: 1, y: 248, z: -2 };
const falling = { now: 1, dry: () => false };

it('wets the brim before the coat and dries it below a roof while the sleeves stay soaked', () => {
  const rain = { ...falling }, clothes = new WetClothes(new Scene(), rain);
  clothes.draw(1, ground, WEATHER.rain);
  expect(clothes.hat.x).toBeGreaterThan(.70);
  expect(clothes.hat.x).toBeGreaterThan(clothes.coat.x);
  clothes.draw(20, ground, WEATHER.rain);
  rain.dry = () => true;
  clothes.draw(18, ground, WEATHER.rain);
  expect(clothes.hat.x).toBeLessThan(.21);
  expect(clothes.hat.z).toBe(0);
  expect(clothes.coat.x).toBeGreaterThan(.6);
});

it('soaks the face first and leaves damp cloth after the skin dries under cover', () => {
  const scene = new Scene(), rain = { ...falling };
  const clothes = new WetClothes(scene, rain);
  expect(wornIn(new Scene())).toBeUndefined();
  expect(wornIn(scene)).toBe(clothes);
  const coat = clothes.coat;
  clothes.draw(1, ground, WEATHER.rain);
  expect(coat.y).toBeGreaterThan(.45);
  expect(coat.x).toBeGreaterThan(.09);
  expect(coat.x).toBeLessThan(coat.y * .5);
  clothes.draw(18, ground, WEATHER.rain);
  expect(coat.x).toBeGreaterThan(.91);
  rain.dry = () => true;
  clothes.draw(12, ground, WEATHER.rain);
  expect(coat.x).toBeGreaterThan(.6);
  expect(coat.y).toBeLessThan(.11);
  const t = coat.clone();
  clothes.draw(0, ground, WEATHER.rain);
  expect(coat.equals(t)).toBe(true);
  clothes.draw(390, ground, WEATHER.dry);
  expect(coat.x).toBe(0);
  expect(coat.y).toBe(0);
});

it('keeps the moving shield wet while it protects the courier while descending', () => {
  const scene = new Scene(), clothes = new WetClothes(scene, falling);
  const rim = { x: 1, y: ground.y + 2, z: -2 };
  movingShelter(scene).canopy(rim, 1, { x: 0, y: 0, z: 0 });
  clothes.draw(9, ground, WEATHER.rain, true);
  expect(clothes.coat.x).toBeLessThan(.01);
  expect(clothes.hat.x).toBeLessThan(.01);
  expect(clothes.canopy.x).toBeGreaterThan(.93);
  clothes.draw(9, { ...ground, x: 4 }, WEATHER.rain);
  expect(clothes.coat.x).toBeGreaterThan(.69);
  expect(clothes.canopy.x).toBeGreaterThan(.3);
  expect(clothes.canopy.x).toBeLessThan(.93);
});

it('gives equal soaking at 20 and 120 fps and needs no roof samples on dry nights', () => {
  let queries = 0;
  function play(hz: number) {
    const rain = { now: 0, dry() { queries++; return false; } };
    const c = new WetClothes(new Scene(), rain);
    c.draw(1, ground, WEATHER.dry);
    rain.now = 1;
    for (let i = 0; i < 2 * hz; i++) c.draw(1 / hz, ground, WEATHER.rain);
    return c.coat;
  }
  expect(play(20).sub(play(120)).lengthSq()).toBeLessThan(1e-8);
  expect(queries).toBe(2 * (20 + 120));
});

it('remembers the wearer across a body exchange without lending the next wearer a wet jacket', () => {
  const s = new Scene(), c = new WetClothes(s, { now: 1, dry: (p) => p.x > 5 });
  const under = { ...ground, x: 8 };
  c.draw(2, ground, WEATHER.rain);
  const out = c.resident('porter', ground, 1.6, false);
  expect(out.x).toBeGreaterThan(.2);
  expect(c.resident('shopkeeper', under, 1.6, false).x).toBe(0);
  const x = out.x, y = out.y;
  expect(c.resident('porter', ground, 1.6, false).x).toBe(x);
  c.draw(3, ground, WEATHER.rain);
  const back = c.resident('porter', under, 1.6, false);
  expect(back).toBe(out);
  expect(back.x).toBeGreaterThan(x * .9);
  expect(back.y).toBeLessThan(y * .67);
});

it('lets a stranger share a passing canopy and keeps a raised hand umbrella dry underneath', () => {
  const scene = new Scene(), c = new WetClothes(scene, falling);
  movingShelter(scene).canopy({ ...ground, y: ground.y + 2.2 }, .94, { x: 0, y: 0, z: 0 });
  c.draw(2, ground, WEATHER.rain);
  expect(c.resident('old', ground, 1.58, false).y).toBe(0);
  const beside = { ...ground, z: ground.z + 2 };
  expect(c.resident('next', beside, 1.58, true).y).toBe(0);
  expect(c.resident('open', beside, 1.58, false).y).toBeGreaterThan(.75);
  c.draw(2, ground, WEATHER.rain);
  expect(c.resident('old', beside, 1.58, false).y).toBeGreaterThan(.75);
});
