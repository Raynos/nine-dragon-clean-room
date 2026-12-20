import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { DistrictDetail, details } from '../../src/cityscape/relief';
import { Skin, type Face } from '../../src/cityscape/faces';

const wall: Face = { at: [0, 200, 0], n: [0,0,1], u: [1,0,0], v: [0,1,0], w: 18, h: 15 };

it('a phone builds near the wall, keeps a margin, then releases and reconstructs identical fittings', () => {
  const parent = new THREE.Group(), metal = new THREE.MeshBasicMaterial();
  const cell = new DistrictDetail('test', [wall], metal, true);
  const approach = (z: number) => cell.update(parent, new THREE.Vector3(4, 204, z), 14);
  approach(70);
  expect(parent.children).toHaveLength(0);
  approach(19);
  const first = cell.mesh!;
  expect(first.visible).toBe(false);
  approach(4);
  expect(first.visible).toBe(true);
  const geo = first.geometry;
  let dropped = 0;
  geo.addEventListener('dispose', () => dropped++);
  approach(26);
  expect(cell.mesh).toBe(first);
  expect(first.visible).toBe(false);
  approach(70);
  expect(dropped).toBe(1);
  expect(parent.children).toHaveLength(0);
  expect(cell.mesh).toBeNull();
  approach(4);
  expect(cell.mesh).not.toBe(first);
  expect(cell.mesh!.material).toBe(metal);
  for (const key of ['position', 'normal', 'aCol', 'aFace']) {
    expect(cell.mesh!.geometry.getAttribute(key).array).toEqual(geo.getAttribute(key).array);
  }
});

it('keeps the desktop set resident and leaves most phone balconies unbuilt at the opening', () => {
  const wallFaces: Face[] = [];
  new Skin().each(f => wallFaces.push(f));
  const mat = new THREE.MeshBasicMaterial(), eye = new THREE.Vector3(-104, 252, -28.5);
  const cells = details(wallFaces, mat, true), scene = new THREE.Group();
  for (const cell of cells) cell.update(scene, eye, 14);
  expect(cells.length).toBeGreaterThan(25);
  expect(scene.children.length).toBeLessThan(cells.length / 5);
  const full = new DistrictDetail('test', [wall], mat, false);
  full.update(scene, eye, 26);
  expect(full.mesh!.visible).toBe(false);
});
