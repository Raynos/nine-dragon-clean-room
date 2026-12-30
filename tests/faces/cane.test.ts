import { Matrix4, Vector3, Vector4 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Cane, HAT, WHOLE, drops } from '../../src/faces/hat';

it('keeps film lighting until play starts, warms every mesh once and never draws beads on a dry day', () => {
  const hat = new Cane(.62), coat = new Vector4(0, 0, 0, 0), water = coat.clone();
  const cut = drops(HAT), whole = drops(WHOLE);
  hat.beads.push(cut, whole);
  const today = { wet: { value: .62 }, drops: { value: 1 } };
  expect(hat.wet.value).toBe(.62);
  hat.rain(water, coat, today, false);
  expect(cut.visible && whole.visible).toBe(true);
  expect(cut.count).toBeGreaterThan(0);
  expect(hat.wet.value).toBe(0);
  hat.rain(water, coat, today, true);
  expect(cut.visible || whole.visible).toBe(false);
  expect(today.drops.value).toBe(0);
  const dry = today.wet.value;
  water.set(1, 1, 1, 6);
  coat.set(.4, .8, 1, 6);
  hat.rain(water, coat, today, true);
  expect(hat.wet.value).toBe(1);
  expect(today.wet.value).toBeGreaterThan(dry);
  expect(today.wet.value).toBeLessThan(coat.y);
  expect(today.drops.value).toBeGreaterThan(0);
  expect(cut.visible && whole.visible).toBe(true);
  expect(whole.count).toBeLessThan(60);
  const sectors = new Set(), m = new Matrix4(), p = new Vector3();
  for (let i = 0; i < whole.count; i++) {
    whole.getMatrixAt(i, m); p.setFromMatrixPosition(m);
    sectors.add(Math.floor(8 + Math.atan2(p.x, p.z) * 8 / Math.PI));
  }
  expect(sectors.size).toBe(16);
});
