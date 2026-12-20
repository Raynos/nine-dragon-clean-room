import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { Geo } from '../../src/look/geo';
import { StreetRanges } from '../../src/look/ranges';

it('clips only mirror submissions that lie wholly below the wet plane', () => {
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 20);
  camera.position.z = 10;
  camera.updateMatrixWorld();
  const frustum = new THREE.Frustum().setFromProjectionMatrix(
    camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse), camera.coordinateSystem);
  const material = new THREE.MeshBasicMaterial();
  const below = new THREE.Mesh(new Geo().box(1, 1, 1, 0, -2).build(), material);
  const crosses = new THREE.Mesh(new Geo().box(1, 1, 1).build(), material);
  const mirror = 1 << 3, shadow = 1 << 4;
  for (const mesh of [below, crosses]) mesh.layers.mask = 1 | mirror | shadow;
  const lower = new StreetRanges(below, shadow, mirror), upper = new StreetRanges(crosses, shadow, mirror);
  lower.update(frustum, frustum, frustum);
  expect(below.layers.mask).toBe(1 | mirror | shadow);
  lower.update(frustum, frustum, frustum, 0);
  upper.update(frustum, frustum, frustum, 0);
  expect(below.layers.mask).toBe(1 | shadow);
  expect(crosses.layers.mask).toBe(1 | mirror | shadow);
});
