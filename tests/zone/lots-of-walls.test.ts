// On a phone a district's walls are put in order lot by lot, so that only one of them stands there twice.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { lotsOfWalls } from '../../src/zone/city/dress';

const tile = (n: number): { part: THREE.BufferGeometry } => ({ part: new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)) }), sizes = (all: { part: THREE.BufferGeometry }[][]): number[][] => all.map((l) => l.map((t) => t.part.attributes.position!.count));
it('keeps them in their order, full but never over, and what is too large by itself', () => {
  expect(sizes(lotsOfWalls([40, 50, 20, 200, 10, 90].map(tile), 100))).toEqual([[40, 50], [20], [200], [10, 90]]);
});
it('leaves a computer one lot, and nothing none', () => { expect(sizes(lotsOfWalls([40, 50, 200].map(tile), Infinity))).toEqual([[40, 50, 200]]); expect(lotsOfWalls([], Infinity)).toEqual([]); });
