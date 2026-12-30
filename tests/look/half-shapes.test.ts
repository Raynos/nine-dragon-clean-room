import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { halfShapes } from '../../src/render/half-shapes';
import { halfFloats } from '../../src/render/half-floats';

it('packs a slice of signed light and cloth values exactly like Three', () => {
  const values = new Float32Array([4, 0, -0, 0, .000017, -.00074, 0, .25, -7.231, -9, 3]).subarray(1, 10);
  expect(halfFloats(values)).toEqual(Uint16Array.from(values, THREE.DataUtils.toHalfFloat));
  expect(halfFloats(values.subarray(2, 2))).toHaveLength(0);
});

it('packs a face\'s shapes with half the bits, filled after three has called them new, and lets the page\'s copy go', async () => {
  halfShapes(); const full = new Float32Array(4 * 2 * 2 * 3), t = new THREE.DataArrayTexture(full, 2, 2, 3); t.type = THREE.FloatType; t.needsUpdate = true;
  full[5] = .0123; full[6] = -.0007; expect(t.type).toBe(THREE.HalfFloatType); expect(t.version).toBe(1);
  const up = (t.image as unknown as { data: ArrayBufferView & ArrayLike<number> }).data, bits = new Uint16Array(up.buffer);
  expect(up.byteLength).toBe(full.byteLength / 2); expect(Math.abs(THREE.DataUtils.fromHalfFloat(bits[5]!) - .0123)).toBeLessThan(1e-5); expect(Math.abs(THREE.DataUtils.fromHalfFloat(bits[6]!) + .0007)).toBeLessThan(1e-6);
  (t.onUpdate as unknown as (t: THREE.Texture) => void)(t); await Promise.resolve(); expect((t.image as { data: unknown }).data).toBeNull();
});
it('leaves other layered pictures as they are', () => {
  halfShapes(); const t = new THREE.DataArrayTexture(new Uint8Array(16), 2, 2, 1); t.needsUpdate = true; expect(t.type).toBe(THREE.UnsignedByteType); expect(t.version).toBe(1); expect((t.image as { data: Uint8Array }).data.length).toBe(16);
});
