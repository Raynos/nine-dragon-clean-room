// The warm-up behind the title shows everything once, and gives it all back as it was.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { WarmUp } from '../../src/game/warm';

it('shows what is hidden whatever its owner says, and gives it back as the owner last had it', () => {
  const scene = new THREE.Scene(), a = new THREE.Mesh(), b = new THREE.Mesh(), lamp = new THREE.PointLight(), box = new THREE.Group(), stock = new THREE.Mesh();
  a.visible = false; b.visible = true; box.visible = false; box.add(lamp); scene.add(a, b, box);
  const w = new WarmUp(scene, () => stock);
  w.show();
  expect([a.visible, b.visible, a.frustumCulled, stock.parent === scene]).toEqual([true, true, false, true]);
  // (a hidden lamp lit would be another shader for everything)
  expect(box.visible).toBe(false);
  b.visible = false;
  expect(b.visible).toBe(true);
  const late = new THREE.Mesh(); late.visible = false; scene.add(late);
  w.show();
  expect(late.visible).toBe(true);
  w.done();
  expect([a.visible, b.visible, late.visible, box.visible, a.frustumCulled, stock.parent]).toEqual([false, false, false, false, true, null]);
  a.visible = true;
  expect(a.visible).toBe(true);
});
