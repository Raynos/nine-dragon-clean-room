import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { Bones, skinOf } from '../../src/crowd/body';
import { STREET_WATER } from '../../src/hero/materials';

it('only the near crowd material contributes lamp scatter and it is part of the shader key', () => {
  const bones = new Bones(64, 1), face = new THREE.Texture();
  const near = skinOf(bones, face, 'night') as THREE.Material & { scatterNode?: { isNode: boolean } };
  const far = skinOf(bones, face, 'night', true);
  expect('scatterNode' in far).toBe(false);
  expect(near.scatterNode?.isNode).toBe(true);
  expect(typeof near.scatterNode).toBe('function');
  const key = near.customProgramCacheKey();
  delete near.scatterNode;
  expect(near.customProgramCacheKey()).not.toBe(key);
});

it('uses the same water on both coats but bends the light around individual drops only in close-up', () => {
  const bones = new Bones(64, 1), face = new THREE.Texture();
  const near = skinOf(bones, face, 'night') as THREE.MeshPhysicalNodeMaterial;
  const far = skinOf(bones, face, 'night', true) as THREE.MeshStandardNodeMaterial;
  function wet(root: unknown): boolean {
    const seen = new Set<unknown>();
    function reads(n: { uuid: string; getChildren(): Iterable<typeof n> }): boolean {
      if (!n || seen.has(n)) return false;
      seen.add(n);
      return n.uuid === STREET_WATER.uuid || Array.from(n.getChildren()).some(reads);
    }
    return reads(root as Parameters<typeof reads>[0]);
  }
  expect(wet(near.colorNode)).toBe(true);
  expect(wet(far.colorNode)).toBe(true);
  expect(wet(near.roughnessNode)).toBe(true);
  expect(wet(far.roughnessNode)).toBe(true);
  expect(wet(far.normalNode)).toBe(false);
  expect(wet(near.normalNode)).toBe(true);
});
