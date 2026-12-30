import * as THREE from 'three/webgpu';
import { it, expect } from 'vitest';
import { SharedMeshes } from '../../src/draw/shared';

interface Draw extends THREE.BatchedMesh {
  _updateDrawParameters(camera: THREE.Camera, geometry: THREE.BufferGeometry, material: THREE.Material, format: string): void;
  _mergedDrawCount: number;
}

function run() {
  const mat = new THREE.MeshBasicMaterial();
  const walls = new SharedMeshes(mat, { walls: true, vertices: 192, indices: 256, pieces: 4 });
  const beam = new THREE.BoxGeometry(60, 1, 1).translate(0, 14, -10);
  beam.computeBoundingBox();
  const sign = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, -10);
  sign.computeBoundingBox();
  walls.add('beam', beam, new THREE.Matrix4());
  walls.add('sign', sign, new THREE.Matrix4());
  const mesh = walls.group.children[0] as Draw;
  const draw = (camera: THREE.Camera) => {
    camera.updateMatrixWorld();
    mesh._updateDrawParameters(camera, mesh.geometry, mat, 'merged');
    return mesh._mergedDrawCount;
  };
  return { walls, draw, mesh, done() { walls.dispose(); mat.dispose(); beam.dispose(); sign.dispose(); } };
}

it('drops a long lintel wholly above the lens without losing its shadow or making it stay hidden', () => {
  const { draw, mesh, walls, done } = run();
  const eye = new THREE.PerspectiveCamera(60, 1, .1, 40);
  const sun = new THREE.OrthographicCamera(-40,40,22,-22,.1,80);
  expect(draw(eye)).toBe(1);
  expect(mesh.getVisibleAt(0)).toBe(true);
  expect(draw(sun)).toBe(2);
  walls.show('sign',false);
  expect(draw(eye)).toBe(0);
  expect(draw(sun)).toBe(1);
  eye.position.y = 14;
  expect(draw(eye)).toBe(1);
  expect(mesh.getVisibleAt(1)).toBe(false);
  done();
});

it('tests the box where it stands in the district and after a change of matrix', () => {
  const { draw, mesh, walls, done } = run();
  const eye = new THREE.PerspectiveCamera(60, 1, .1, 40);
  mesh.position.y = -10;
  mesh.updateMatrix();
  mesh.updateMatrixWorld();
  expect(draw(eye)).toBe(1);
  walls.move('sign',new THREE.Matrix4().makeTranslation(0,10,0));
  expect(draw(eye)).toBe(2);
  walls.move('beam',new THREE.Matrix4().makeRotationZ(Math.PI));
  expect(draw(eye)).toBe(1);
  done();
});
