import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { Geo, xform } from '../../src/look/geo';
import { Kit, KitBatch } from '../../src/look/kit';
import { lookTier } from '../../src/look/tier';
import { TIERS } from '../../src/render/tier';

it('preserves the instance prefix and keeps changed ranges pending until uploaded', () => {
  const kit = new Kit(lookTier(TIERS.desktop), { kit: new THREE.MeshBasicMaterial() });
  kit.define('post', { about: 'post', size: [1, 1, 1], full: () => [{ geo: new Geo().box(1, 1, 1) }] });
  const a = kit.chunk(), b = kit.chunk(), c = kit.chunk(), batch = new KitBatch(kit);
  a.add('post', xform(1, 0, 0));
  a.add('post', xform(2, 0, 0));
  b.add('post', xform(3, 0, 0));
  c.add('post', xform(4, 0, 0));
  batch.set([a, b]);
  const mesh = batch.group.children[0] as THREE.InstancedMesh;
  const attrs = [mesh.instanceMatrix, ...['aSeed', 'aTint', 'aData'].map((k) =>
    mesh.geometry.getAttribute(k) as THREE.InstancedBufferAttribute)];
  for (const attr of attrs) attr.clearUpdateRanges();

  batch.set([a]);
  expect(mesh.count).toBe(2);
  for (const attr of attrs) expect(attr.updateRanges).toEqual([]);

  batch.set([a, c]);
  expect(mesh.count).toBe(3);
  expect([12, 28, 44].map((i) => mesh.instanceMatrix.array[i])).toEqual([1, 2, 4]);
  for (const attr of attrs) expect(attr.updateRanges).toEqual([{ start: attr.itemSize * 2, count: attr.itemSize }]);

  batch.set([b, a, c]);
  batch.set([b, a]);
  expect(mesh.count).toBe(3);
  expect([12, 28, 44].map((i) => mesh.instanceMatrix.array[i])).toEqual([3, 1, 2]);
  const radius = Math.sqrt(3) / 2;
  expect(mesh.boundingBox?.min.x).toBeCloseTo(1 - radius);
  expect(mesh.boundingBox?.max.x).toBeCloseTo(3 + radius);
  for (const attr of attrs) expect(attr.updateRanges).toEqual([{ start: 0, count: attr.itemSize * 4 }]);

  for (const attr of attrs) attr.clearUpdateRanges();
  batch.set([]);
  expect(mesh.count).toBe(0);
  batch.set([b, a]);
  expect(mesh.count).toBe(3);
  for (const attr of attrs) expect(attr.updateRanges).toEqual([{ start: 0, count: attr.itemSize * 3 }]);
});
