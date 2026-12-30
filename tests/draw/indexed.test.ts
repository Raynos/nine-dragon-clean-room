import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { SharedMeshes } from '../../src/draw/shared';
import { Joined } from '../../src/draw/whole';

it('streams packed indices into near and far batches without a call per index', () => {
  const g = new THREE.BoxGeometry(2, 2, 2, 8, 8, 8);
  const get = vi.spyOn(g.index!, 'getX');
  const mat = new THREE.MeshBasicMaterial(), near = new SharedMeshes(mat);
  near.add('one', g, new THREE.Matrix4());
  const far = new Joined(1, 65536, g.index!.count, mat);
  far.addGeometry(g);
  expect(get).not.toHaveBeenCalled();
  near.dispose(); far.dispose(); mat.dispose(); g.dispose();
});

it.each([256, 65536])('preserves ranges, bounds and padding when a smaller piece comes in (%i vertices)', (capacity) => {
  const mat = new THREE.MeshBasicMaterial(), a = new THREE.BatchedMesh(2, capacity, 400, mat), b = new Joined(2, capacity, 400, mat);
  const front = new THREE.BoxGeometry(), large = new THREE.BoxGeometry(8, 8, 8, 2, 2, 2);
  const small = new THREE.BoxGeometry(2, 2, 2).translate(12, 1, -6);
  small.setIndex(new THREE.BufferAttribute(new Uint32Array(small.index!.array), 1));
  small.computeBoundingBox(); small.computeBoundingSphere();
  for (const mesh of [a, b]) {
    mesh.addGeometry(front);
    const id = mesh.addGeometry(large, 80, 160);
    mesh.setGeometryAt(id, small);
  }
  small.boundingBox!.makeEmpty(); small.boundingSphere!.makeEmpty();
  expect(b.getBoundingBoxAt(1, new THREE.Box3())).toEqual(a.getBoundingBoxAt(1, new THREE.Box3()));
  expect(b.getBoundingSphereAt(1, new THREE.Sphere())).toEqual(a.getBoundingSphereAt(1, new THREE.Sphere()));
  expect(b.getGeometryRangeAt(1)).toEqual(a.getGeometryRangeAt(1));
  const buffers = (mesh: THREE.Mesh) => [mesh.geometry.index!, ...Object.values(mesh.geometry.attributes)]
    .map(x => ({ ranges: (x as THREE.BufferAttribute).updateRanges, array: x.array.slice(0, 400) }));
  expect(buffers(b)).toEqual(buffers(a));
  expect(() => b.setGeometryAt(0, large)).toThrow(/reserved/i);
  expect(() => b.setGeometryAt(1, small.deleteAttribute('normal'))).toThrow(/normal/i);
  a.dispose(); b.dispose(); mat.dispose(); front.dispose(); large.dispose(); small.dispose();
});
