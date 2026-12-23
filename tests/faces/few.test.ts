import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { Few } from '../../src/faces/few';

const all = new Float32Array(90); for (const p of [2, 3, 17, 29]) all.set([p, 0, -p / 7], p * 3);

test('a move of a face says the same of every point as the whole table, in order and out of it', () => {
  const few = new Few(all), whole = new THREE.BufferAttribute(all, 3), a = new THREE.Vector3(), b = new THREE.Vector3(); expect(few.count).toBe(30); expect(few.array).toHaveLength(12);
  for (const i of [...Array(30).keys(), 17, 3, 29, 0, 2, 16, 28, 4]) expect(a.fromBufferAttribute(few, i)).toEqual(b.fromBufferAttribute(whole, i));
});
test('a move that moves nothing holds nothing', () => { const few = new Few(new Float32Array(30)); expect(few.count).toBe(10); expect(few.array).toHaveLength(0); expect(few.getX(4)).toBe(0); });
