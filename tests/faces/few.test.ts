import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { Few } from '../../src/faces/few';
import { movesOf } from '../../src/faces/own';

const all = new Float32Array(90); for (const p of [2, 3, 17, 29]) all.set([p, 0, -p / 7], p * 3);

test('a move of a face says the same of every point as the whole table, in order and out of it', () => {
  const few = new Few(all), whole = new THREE.BufferAttribute(all, 3), a = new THREE.Vector3(), b = new THREE.Vector3(); expect(few.count).toBe(30); expect(few.array).toHaveLength(12);
  for (const i of [...Array(30).keys(), 17, 3, 29, 0, 2, 16, 28, 4]) expect(a.fromBufferAttribute(few, i)).toEqual(b.fromBufferAttribute(whole, i));
});
test('a move that moves nothing holds nothing', () => { const few = new Few(new Float32Array(30)); expect(few.count).toBe(10); expect(few.array).toHaveLength(0); expect(few.getX(4)).toBe(0); });
test('the moves of a shape lie side by side in one picture; sent, the page has no copy; given back and drawn again, it is made anew', () => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(90), 3)); g.morphAttributes.position = [new Few(new Float32Array(90)), new Few(all)]; g.morphAttributes.normal = [new Few(all), new Few(new Float32Array(90))];
  const m = movesOf(g, new THREE.Matrix4()), one = m.picture, from = THREE.DataUtils.fromHalfFloat, data = one.image.data as Uint16Array, layer = data.length / 2; expect([m.count, one.image.depth, one.type]).toEqual([2, 2, THREE.HalfFloatType]); expect(g.morphAttributes).toEqual({});
  // (a point's place and then its normal; the second move has the places, the first one the normals)
  for (const p of [2, 3, 17, 29]) { expect(from(data[layer + p * 8]!)).toBeCloseTo(p, 2); expect(from(data[layer + p * 8 + 2]!)).toBeCloseTo(-p / 7, 2); expect(from(data[p * 8 + 4]!)).toBeCloseTo(p, 2); expect(data[p * 8]).toBe(0); } expect(data[layer + 16 * 8]).toBe(0);
  one.onUpdate!(one); expect(one.image.data).toBeNull(); expect(m.picture).toBe(one); let gone = 0; one.addEventListener('dispose', () => { gone++; }); g.dispose(); expect(gone).toBe(1); expect(m.picture).not.toBe(one); expect((m.picture.image.data as Uint16Array)[layer + 17 * 8]).toBe(THREE.DataUtils.toHalfFloat(17));
});
