import { expect, it } from 'vitest';
import { ClothLight, fabricAt } from '../../src/hero/cloth-light';

const hero = { x: 1, y: 250, z: 114 };
const fish = { at: { x: 3, y: 252, z: 114 }, size: 1, along: { x: 0, y: 0, z: 1 } };
const wick = { ...fish.at, size: 1, heat: 1 };

it('reads the same passing lamp above the scarf and below the canopy, in their own scene', () => {
  const scene = {}, light = new ClothLight(scene, { cast: () => null });
  light.draw(1, hero, [fish], []);
  const coat = fabricAt(scene, false), umbrella = fabricAt(scene, true);
  expect(coat.axis.x).toBeGreaterThan(.7);
  expect(coat.axis.y).toBeGreaterThan(0);
  expect(umbrella.axis.y).toBeLessThan(0);
  expect(coat.light.x).toBeGreaterThan(coat.light.y);
  expect(coat.light.y).toBeGreaterThan(coat.light.z);
  expect(fabricAt({}, true).light.length()).toBe(0);
  const r = coat.light.x;
  light.draw(1, hero, [{ ...fish, at: { ...fish.at, x: 5 } }], []);
  expect(coat.light.x).toBeLessThan(r * .4);
  light.cover();
  expect(coat.light.length()).toBe(0);
  expect(umbrella.light.length()).toBe(0);
  light.end();
  expect(fabricAt(scene, false).light.length()).toBe(0);
});

it('shades the spill behind a wall, bounds the casts, and forgets unlit paper and old visits', () => {
  const scene = {}, papers = Array.from({ length: 72 }, (_, i) => ({ ...wick, x: 1 + i * .055 }));
  let wall = true, casts = 0;
  const light = new ClothLight(scene, { cast() { casts++; return wall ? { t: .1 } : null; } });
  const coat = fabricAt(scene, false);
  light.draw(.1, hero, [fish], papers);
  expect(coat.light.length()).toBe(0);
  expect(casts).toBeLessThanOrEqual(4);
  wall = false;
  light.draw(.1, hero, [], papers);
  expect(coat.light.x).toBeGreaterThan(.01);
  light.draw(1, hero, [], [{ ...wick, heat: 0 }]);
  expect(coat.light.length()).toBeLessThan(.001);
  light.draw(.1, hero, [fish], []);
  light.draw(.01, { ...hero, x: -40 }, [fish], []);
  expect(coat.light.length()).toBe(0);
  const b = new ClothLight(scene, { cast: () => null });
  b.draw(.1, hero, [fish], []);
  light.end();
  expect(fabricAt(scene, false).light.x).toBeGreaterThan(0);
  b.end();
});
