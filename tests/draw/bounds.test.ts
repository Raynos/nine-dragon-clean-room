import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { bounded, boundsOf } from '../../src/draw/bounds';
import { drawn, plain } from '../../src/look/far/cells';

const cloud = (n: number): Float32Array => { let s = 11; const rnd = (): number => (s = (s * 48271) % 2147483647) / 2147483647; return Float32Array.from({ length: n * 3 }, (_, i) => (rnd() - 0.3) * [40, 9, 200][i % 3]!); };
const of = (p: Float32Array): THREE.BufferGeometry => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)).setIndex([0, 1, 2]);
it('gives the same box and ball as three does', () => {
  const p = cloud(5000), mine = bounded(of(p)), his = of(p); his.computeBoundingBox(); his.computeBoundingSphere();
  expect(mine.boundingBox).toEqual(his.boundingBox); expect(mine.boundingSphere!.center.distanceTo(his.boundingSphere!.center)).toBeLessThan(1e-9); expect(mine.boundingSphere!.radius).toBeCloseTo(his.boundingSphere!.radius, 9);
});
it('nothing in it: an empty box, and a ball that no view holds', () => { const g = bounded(of(new Float32Array())); expect(g.boundingBox!.isEmpty()).toBe(true); expect([g.boundingSphere!.radius, g.boundingSphere!.center.x]).toEqual([0, 0]); });
it('goes along with the arrays from a worker, and is not asked for again on the page', () => {
  const p = cloud(300), sent = structuredClone(plain(of(p))); expect(sent.bounds).toEqual(boundsOf(p)); const g = drawn(sent); expect(g.boundingSphere!.radius).toBe(boundsOf(p)[6]); expect(g.boundingBox!.max.x).toBe(boundsOf(p)[3]);
});
