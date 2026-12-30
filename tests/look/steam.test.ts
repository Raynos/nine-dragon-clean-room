import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { steamMesh } from '../../src/look/parts/steam';

it('keeps every drifting corner inside the district steam bounds', () => {
  const sources = [
    { at: [31, 2, -21] as const, wide: .7, high: 2.4, thick: .8 },
    { at: [38, 12, 16] as const, wide: 6, high: 41, thick: .3 },
  ];
  const { mesh } = steamMesh(sources, [], new THREE.Texture());
  const { boundingBox, boundingSphere } = mesh.geometry;
  expect(boundingBox).toBeTruthy();
  expect(boundingSphere).toBeTruthy();
  for (const { at: [x, y, z], wide, high } of sources) {
    for (const side of [-1, 1]) for (const depth of [-1, 1]) for (const height of [0, 1]) {
      const corner = new THREE.Vector3(x + side * wide * 1.55 + .25 * height,
        y + height * high + (2 * height - 1) * wide * 1.5, z + depth * wide * 1.55);
      expect(boundingBox!.containsPoint(corner)).toBe(true);
      expect(boundingSphere!.containsPoint(corner)).toBe(true);
    }
  }
});

it('culls steam behind the eye and keeps a translated pot as soon as its plume is in view', () => {
  const { mesh } = steamMesh([{ at: [200, 1, 0], wide: .8, high: 3, thick: 1 }], [], new THREE.Texture());
  const eye = new THREE.PerspectiveCamera(45, 1, .1, 200);
  const lens = new THREE.Frustum().setFromProjectionMatrix(eye.projectionMatrix);
  expect(mesh.frustumCulled).toBe(true);
  mesh.position.set(-200, 0, 12); mesh.updateMatrixWorld();
  expect(lens.intersectsObject(mesh)).toBe(false);
  mesh.position.set(-200, -5, -8); mesh.updateMatrixWorld();
  expect(lens.intersectsObject(mesh)).toBe(true);
});
