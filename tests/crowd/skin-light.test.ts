import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { Bones, skinOf } from '../../src/crowd/body';
import { STREET_WATER } from '../../src/hero/materials';
import { openings } from '../../src/crowd/skin-light';
import { make } from '../../src/crowd/cut';
import { cityRoster } from '../../src/crowd/wardrobe';
import { MAT } from '../../src/hero/geo';

it('draws the upper shadow down with the lid and leaves enamel in shade behind a small smile', () => {
  const out = new THREE.Vector4(), face = { jaw: .0132, lid: .15, eyePitch: .12, eyeYaw: -.09 };
  const eye = new THREE.Quaternion().setFromEuler(new THREE.Euler(face.eyePitch, face.eyeYaw, 0, 'YXZ'));
  openings(out, face, .8, eye, eye);
  expect(out.x).toBeCloseTo(Math.sin(face.eyeYaw) * Math.cos(face.eyePitch));
  expect(out.y).toBeCloseTo(Math.sin(face.eyePitch));
  expect(out.z).toBeGreaterThan(.2);
  expect(out.w).toBeLessThan(.12);
  openings(out, { ...face, jaw: .144, lid: .8 }, .8, eye, eye);
  expect(out.z).toBeLessThan(-.25);
  expect(out.w).toBeGreaterThan(.68);
  expect(out.w).toBeLessThan(1);
});

it('shares one shader without giving leather soles the shade of the teeth', async () => {
  const { body } = await make({ ...cityRoster()[5], figure: undefined });
  let mouth = 0;
  for (const v of new Set(body.idx)) {
    if (body.mat[v] !== MAT.sole) continue;
    const inside = v >= body.head[0] && v < body.head[1];
    const marker = Math.abs(body.uv1[v * 2] - .004) + Math.abs(body.uv1[v * 2 + 1] - .004) < .001;
    if (inside) mouth++;
    expect(marker).toBe(inside);
  }
  expect(mouth).toBeGreaterThan(30);
});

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

it('filters the nail highlights against their size in the frame on the near body alone', () => {
  const bones = new Bones(64, 1), face = new THREE.Texture();
  interface Part {
    method?: string;
    aNode?: { components?: string; node?: { getAttributeName?(): string } };
    getChildren(): Iterable<Part>;
  }
  const highlight = (lite: boolean) => {
    const m = skinOf(bones, face, 'night', lite) as THREE.MeshStandardNodeMaterial;
    const seen = new Set<Part>();
    const filters = (n: Part): boolean => {
      if (seen.has(n)) return false;
      seen.add(n);
      // buildHand stores the remaining length from the nail tip in uv1.y.
      if (n.method === 'fwidth' && n.aNode?.components === 'y' && n.aNode.node?.getAttributeName?.() === 'uv1') return true;
      return Array.from(n.getChildren()).some(filters);
    };
    return filters(m.roughnessNode as unknown as Part);
  };
  expect(highlight(false)).toBe(true);
  expect(highlight(true)).toBe(false);
});
