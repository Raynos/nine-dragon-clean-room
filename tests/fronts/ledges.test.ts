import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { Ledges } from '../../src/look/parts/ledges';
import { PART, STRIDE } from '../../src/fronts/eaves';
import { cellOf, type CellId } from '../../src/core/space';

const eye = new THREE.Vector3(0, 150, 100);
const camera = new THREE.PerspectiveCamera(55, 1.6, .1, 600);
camera.position.copy(eye);
camera.updateMatrixWorld();
const id = cellOf(0, 150, 0);
const one = [0, 158, 0, 0, 1.5, .16, .81, 1, .26, .24, .22, PART.slab];

test('the sides and top of the picture each have their own margin, including after a lens change', () => {
  const cam = camera.clone();
  const s = new Ledges(cam, false, () => {});
  const at = (x: number, y: number, z = 0, k: number = PART.slab) => [x, y, z, ...one.slice(3, -1), k];
  const count = () => { s.draw(eye, true); return s.mesh.geometry.instanceCount; };
  s.stands(id, true);
  count();
  s.answer(new Float32Array([
    ...one, ...at(0, 222), ...at(72, 150), ...at(115, 150), ...at(0, 157, -70, PART.sill),
  ]));
  expect(count()).toBe(2);
  cam.aspect = .5;
  expect(count()).toBe(1);
  cam.aspect = 1.6;
  cam.rotation.z = Math.PI / 2;
  expect(count()).toBe(2);
  expect(s.mesh.geometry.getAttribute('iWall').getY(1)).toBe(222);
  cam.rotation.y = Math.PI;
  expect(count()).toBe(0);
  s.end();
});

test('a late reply cannot put hardware back on a demolished wall', () => {
  const pending: CellId[] = [], s = new Ledges(camera, false, i => pending.push(i));
  const draw = () => s.draw(eye, true);
  s.stands(id, true);
  draw();
  expect(pending).toEqual([id]);
  s.stands(id, false);
  s.answer(new Float32Array(one));
  draw();
  expect(s.mesh.geometry.instanceCount).toBe(0);
  s.stands(id, true);
  draw();
  expect(pending).toEqual([id, id]);
  s.answer(new Float32Array(one));
  draw();
  expect(s.mesh.geometry.instanceCount).toBe(1);
  expect(s.mesh.castShadow).toBe(false);
  s.near(id, true);
  draw();
  expect(s.mesh.geometry.instanceCount).toBe(0);
  s.near(id, false);
  draw();
  expect(s.mesh.geometry.instanceCount).toBe(1);
  expect(pending).toHaveLength(2);
  s.stands(id, false);
  draw();
  expect(s.mesh.geometry.instanceCount).toBe(0);
  s.end();
});

test.each([true, false])('prefer the real street, skip hidden backs and cap uploads, phone %s', phone => {
  let asks = 0;
  const s = new Ledges(camera, phone, () => asks++), g = s.mesh.geometry;
  s.stands(id, true);
  s.draw(eye, false);
  expect(asks).toBe(0);
  s.draw(eye, true);
  expect(asks).toBe(1);
  const array = new Float32Array(STRIDE * 60_000);
  for (let i = 0; i < array.length; i += STRIDE) array.set(one, i);
  array[7] = -1;
  array[STRIDE] = 97;
  array[STRIDE + 2] = 348;
  array[STRIDE * 2] = .6;
  s.answer(array);
  s.draw(eye, true);
  const a = g.getAttribute('iWall') as THREE.InterleavedBufferAttribute;
  expect(g.instanceCount).toBeGreaterThan(10);
  expect(a.getX(0)).toBeCloseTo(.6);
  expect(g.instanceCount).toBeLessThanOrEqual(a.count);
  expect(g.instanceCount * g.index!.count / 3).toBeLessThanOrEqual(phone ? 32_000 : 90_000);
  const now = a.data.version;
  for (let k = 0; k < 5; k++) s.draw(eye, true);
  expect(a.data.version).toBe(now);
  expect(asks).toBe(1);
  s.end();
});
