import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { onePass } from '../../src/render/one-pass';

/** as three's own renderer does it: back and front apart, unless the material says one pass */
const passes = (m: THREE.Material): number => {
  let n = 0; const r = { renderObject(...a: unknown[]) { const by = a[4] as THREE.Material; n += by.transparent && by.side === THREE.DoubleSide && !by.forceSinglePass ? 2 : 1; } };
  onePass(r); r.renderObject({}, {}, {}, {}, m, null, null); return n;
};

it('draws light in the air, smoke and marks once, not back and front apart', () => {
  expect(passes(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }))).toBe(1);
  expect(passes(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }))).toBe(1);
});
it('leaves what may hide itself as three draws it, and touches nothing else', () => {
  expect(passes(new THREE.MeshStandardNodeMaterial({ transparent: true, side: THREE.DoubleSide }))).toBe(2);
  const solid = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), front = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  expect(passes(solid)).toBe(1); expect(passes(front)).toBe(1); expect(solid.forceSinglePass).toBe(false); expect(front.forceSinglePass).toBe(false);
});
it('three still splits by that switch, or this file is of no use', async () => {
  const { readFileSync } = await import('node:fs'); const text = readFileSync(new URL('../../node_modules/three/build/three.webgpu.js', import.meta.url), 'utf8');
  expect(text).toContain('if ( material.transparent === true && material.side === DoubleSide && material.forceSinglePass === false ) {');
});
