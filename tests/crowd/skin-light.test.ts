import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { Bones, skinOf } from '../../src/crowd/body';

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
