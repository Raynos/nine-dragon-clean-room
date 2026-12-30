import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { reachesMap, Stale } from '../../src/zone/city/stale';

test('refresh only walls that can change the last map, even far up the ray of the sun', () => {
  const sun = new THREE.DirectionalLight(), s = sun.shadow;
  Object.assign(s.camera, { left: -64, right: 64, top: 64, bottom: -64, near: 1, far: 364 }); s.camera.updateProjectionMatrix();
  const aim = (z: number): void => {
    sun.position.set(-300, 0, z); sun.target.position.set(0, 0, z);
    sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); s.updateMatrices(sun);
  };
  const box = (x: number, z: number) => ({ min: { x, y: 0, z }, max: { x: x + 2, y: 10, z: z + 2 } });
  const street = { box: box(0, 80) }, tower = box(-270, 0);
  aim(0);
  expect(reachesMap(s, street)).toBe(true); // no map yet
  s.map = new THREE.RenderTarget();
  expect(reachesMap(s, street)).toBe(false);
  expect(reachesMap(s, { box: box(-320, 0) })).toBe(false);
  expect(reachesMap(s, { box: tower })).toBe(true);
  expect(reachesMap(s, { ...street, covers: [tower] })).toBe(true);
  expect(reachesMap(s, { ...street, gone: [tower] })).toBe(true);
  expect(reachesMap(s, { box: box(0, 65) })).toBe(true); // eaves
  aim(24);
  expect(reachesMap(s, street)).toBe(true);
  s.dispose();
});

test('a district that comes while he stands has its shadow in the next picture, once', () => {
  const s = new Stale(); expect(s.tick(0.016, 5, false)).toBe(false); s.now(); expect(s.tick(0.016, 5, false)).toBe(true); expect(s.tick(0.016, 5, false)).toBe(false);
});
test('cells that come one after another redraw it every second or so at most, and the last one is not forgotten', () => {
  const s = new Stale(); let n = 0; s.tick(0.016, 0, true); for (let i = 1; i <= 150; i++) if (s.tick(1 / 60, i, false)) n++;
  expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(4); for (let i = 0; i < 90; i++) if (s.tick(1 / 60, 150, false)) n++; expect(n).toBeLessThan(5); expect(s.tick(2, 150, false)).toBe(false);
});
test('what he redraws by walking is not drawn twice', () => { const s = new Stale(); s.now(); expect(s.tick(0.016, 1, true)).toBe(false); expect(s.tick(1, 1, false)).toBe(false); });
