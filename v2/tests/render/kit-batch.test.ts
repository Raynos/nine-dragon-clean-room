import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { Geo, xform } from '../../src/look/geo';
import { Kit, KitBatch } from '../../src/look/kit';
import { registerModules } from '../../src/look/modules';
import { defineStack, dressStack } from '../../src/look/stack';
import { lookTier } from '../../src/look/tier';
import { TIERS } from '../../src/render/tier';

it('keeps the same windows and colours when the phone packs rooftop flats into street detail', () => {
  function wall(name: 'desktop' | 'phone', yaw: number) {
    const kit = new Kit(lookTier(TIERS[name]), { kit: new THREE.MeshBasicMaterial() });
    registerModules(kit);
    defineStack(kit);
    const chunk = kit.chunk();
    dressStack(kit, chunk, { x: -73, y: 264, z: -33, yaw, bays: 9, floors: 4, seed: 555,
      detail: p => p.y < 271 ? 2 : 1, skip: (i, f) => i === 3 && f < 2 });
    const panes = chunk.buckets.get(kit._parts('pane', false, 0)[0])!;
    const near = [...kit.counts.keys()].filter(k => k.startsWith('wc.') && k !== 'wc.far')
      .map(k => chunk.buckets.get(kit._parts(k, false, 0)[0])!);
    return { chunk, near, panes, far: kit.counts.get('wc.far') };
  }
  for (const yaw of [0, Math.PI]) {
    const desktop = wall('desktop', yaw), phone = wall('phone', yaw);
    expect(phone.chunk.triangles).toBe(desktop.chunk.triangles);
    expect(phone.far).toBe(18);
    expect(desktop.near.length).toBeGreaterThan(4);
    expect(phone.near).toHaveLength(0);
    for (const key of ['m', 'seed', 'data'] as const) expect(phone.panes[key]).toEqual(desktop.panes[key]);
    const [detail] = phone.chunk.buildStatics().children as THREE.Mesh[];
    expect(detail.layers.mask).toBe(2);
    expect(detail.castShadow).toBe(false);
    const seeds = detail.geometry.getAttribute('aSeed'), tint = detail.geometry.getAttribute('aTint');
    const bySeed = new Map<number, number[]>();
    for (let i = 0; i < seeds.count; i++) bySeed.set(seeds.getX(i), [tint.getX(i), tint.getY(i), tint.getZ(i)]);
    expect(bySeed.size).toBe(16);
    for (const b of desktop.near) b.seed.forEach((s,i) =>
      expect(bySeed.get(Math.fround(s))).toEqual(b.tint.slice(i*3,i*3+3).map(Math.fround)));
  }
});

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
