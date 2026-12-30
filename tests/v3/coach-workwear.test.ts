import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { bucketIn, HO, lidOn } from '../../src/foes/clips/crew';
import { create } from '../../src/hero/hero';

it('forms Ho’s pail and helmet in the mesh and shares one close material while keeping the rim separate', () => {
  const ho = create(HO.params, HO.seed, 'npc', { outfit: HO.outfit }), pail = bucketIn(ho), hat = lidOn(ho);
  const wall = pail.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardNodeMaterial>;
  const shell = hat.children[0] as typeof wall;
  expect(shell.material).toBe(wall.material);
  expect(wall.material.normalNode).toBeTruthy();
  expect(wall.material.roughnessNode).toBeTruthy();
  expect(wall.material.metalnessNode).toBeTruthy();
  expect(pail.children.find(c => (c as THREE.Mesh).geometry.type === 'TorusGeometry')?.position.y).toBeCloseTo(-.175 * ho.body.s);
  const shape = new THREE.Box3().setFromBufferAttribute(wall.geometry.getAttribute('position') as THREE.BufferAttribute);
  expect(shape.getSize(new THREE.Vector3()).y / ho.body.s).toBeCloseTo(.25, 2);
  const visor = new THREE.Box3().setFromBufferAttribute(shell.geometry.getAttribute('position') as THREE.BufferAttribute);
  expect(visor.max.z + visor.min.z).toBeGreaterThan(.012 * ho.rig.m.hk);
  let triangles = 0, draws = 0;
  for (const o of [hat, pail]) o.traverse(child => {
    const g = (child as THREE.Mesh).geometry;
    if (!g) return;
    draws++; triangles += (g.index?.count ?? g.attributes.position.count) / 3;
    expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
    expect(g.attributes.normal.array.every(Number.isFinite)).toBe(true);
  });
  expect(draws).toBeLessThanOrEqual(6);
  expect(triangles).toBeLessThan(11000);
});
