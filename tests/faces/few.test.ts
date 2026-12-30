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
test('the moves of a shape lie in one picture, point by point; given back and drawn again, it is made anew', () => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(90), 3)); g.morphAttributes.position = [new Few(new Float32Array(90)), new Few(all)]; g.morphAttributes.normal = [new Few(all), new Few(new Float32Array(90))];
  const m = movesOf(g, new THREE.Matrix4()), one = m.picture, from = THREE.DataUtils.fromHalfFloat, data = one.image.data as Uint16Array, texel = (i: number): number[] => [...data.subarray(i * 4, i * 4 + 4)].map(from); expect([m.count, one.type]).toEqual([2, THREE.HalfFloatType]); expect(g.morphAttributes).toEqual({});
  /* as the shader reads it */ const goes = (p: number, move: number): number[] => { const [lo, hi, many] = texel(p); for (let i = 0; i < many!; i++) { const a = texel(lo! + hi! * 1024 + i * 2), b = texel(lo! + hi! * 1024 + i * 2 + 1); if (a[3] === move) return [...a.slice(0, 3), ...b.slice(0, 3)]; } return [0, 0, 0, 0, 0, 0]; };
  // (the second move has the places, the first one the normals)
  for (let p = 0; p < 30; p++) for (const move of [0, 1]) [all[p * 3]!, 0, all[p * 3 + 2]!].forEach((v, c) => { expect(goes(p, move)[move ? c : 3 + c]).toBeCloseTo(v, 2); expect(goes(p, move)[move ? 3 + c : c]).toBe(0); });
  expect(texel(4)[2]).toBe(0); expect(texel(17)[2]).toBe(2); expect(m.picture).toBe(one); let gone = 0; one.addEventListener('dispose', () => { gone++; }); g.dispose(); expect(gone).toBe(1); expect(m.picture).not.toBe(one); expect(m.picture.image.data).toBe(data);
  // (somebody else in the same shape)
  expect(movesOf(g, new THREE.Matrix4()).picture).toBe(m.picture);
});
test('what goes less far than anybody sees is no move', () => { const some = new Float32Array(9); some.set([1e-6, 0, 0, 1e-3, 0, 0], 0); expect(new Few(some, 1e-5).array).toHaveLength(3); expect(new Few(some).array).toHaveLength(6); });

test('point headers above 1024 share one pair of texels when both the vertex and its normal move', () => {
  const n = 2051, g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), b = new Float32Array(n * 3);
  a.set([0, 1 / 4, -1 / 8]); a.set([1 / 16, 0, 1 / 2], 2050 * 3);
  b.set([0, 0, 1e-5]); b.set([0, 1 / 8, -1 / 4], 2050 * 3);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const still = new Few(new Float32Array(n * 3));
  g.morphAttributes.position = [new Few(a), ...Array<THREE.BufferAttribute>(23).fill(still)];
  g.morphAttributes.normal = [new THREE.BufferAttribute(b, 3), ...Array<THREE.BufferAttribute>(22).fill(still), new Few(b)];
  const { picture, count } = movesOf(g, new THREE.Matrix4()), data = picture.image.data as Uint16Array;
  const read = (i: number, size: number) => [...data.subarray(i * 4, i * 4 + size)].map(THREE.DataUtils.fromHalfFloat);
  expect(count).toBe(24);
  expect(read(0, 4)).toEqual([3, 2, 1, 0]);
  expect(read(2049, 4)).toEqual([5, 2, 0, 0]);
  expect(read(2050, 4)).toEqual([5, 2, 2, 0]);
  expect(read(n, 8)).toEqual([0, 1 / 4, -1 / 8, 0, 0, 0, 0, 0]);
  expect(read(n + 2, 8)).toEqual([1 / 16, 0, 1 / 2, 0, 0, 1 / 8, -1 / 4, 0]);
  expect(read(n + 4, 8)).toEqual([0, 0, 0, 23, 0, 1 / 8, -1 / 4, 0]);
  g.dispose();
});
