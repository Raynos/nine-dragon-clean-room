// Arrays nobody needs any more are given back at once on a phone, and only those.
import * as THREE from 'three/webgpu';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FREES, frees } from '../../src/core/frees';
import { empties, Uploaded } from '../../src/draw/uploaded';
import { inPieces, type Device } from '../../src/render/in-pieces';

beforeEach(() => { FREES.phone = true; }); afterEach(() => { FREES.phone = false; });
const shape = (pos: Float32Array): THREE.BufferGeometry => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array([0, 1, 2]), 1)); return g; };

it('gives back a whole buffer, never a part of one, and keeps ordinary desktop arrays', () => {
  const own = new Float32Array(9), all = new ArrayBuffer(64), part = new Float32Array(all, 0, 4); frees(own); frees(part); expect([own.length, part.length]).toEqual([0, 4]);
  FREES.phone = false; const pc = new Float32Array(9); frees(pc); expect(pc.length).toBe(9);
});
it('reclaims large desktop uploads after the frame, keeping views and shared storage', () => {
  FREES.phone = false;
  vi.useFakeTimers();
  try {
    const n = 3 * 32768, own = new Float32Array(n), shared = new Float32Array(n), partial = new Float32Array(n + 3);
    const small = new Float32Array(9), stillUsed = new Float32Array(n);
    empties(shape(own));
    empties(shape(shared), true);
    empties(shape(partial.subarray(3)));
    empties(shape(small));
    frees(stillUsed);
    expect(own.length).toBe(n);
    vi.runAllTimers();
    expect(own.length).toBe(0);
    expect([shared.length, partial.length, small.length, stillUsed.length]).toEqual([n, n + 3, 9, n]);
  } finally { vi.useRealTimers(); }
});
it('gives back what a shape was made of, unless others may have it too', () => {
  const own = new Float32Array(9), ours = new Float32Array(9), a = shape(own), b = shape(ours); empties(a); empties(b, true); expect([own.length, ours.length]).toEqual([0, 9]); expect([a, b].map((g) => g.attributes.position!.array.length)).toEqual([0, 0]);
  const on = new Map<object, { version: number }>(), sent = new Uploaded({ _attributes: on }), c = new Float32Array(9), d = new Float32Array(9), x = shape(c), y = shape(d); sent.add(x); sent.shares(y); sent.tick(); expect([c.length, d.length, sent.left]).toEqual([9, 9, 2]);
  for (const g of [x, y]) for (const at of [g.index!, g.attributes.position!]) on.set(at, { version: (at as THREE.BufferAttribute).version }); sent.tick(); expect([c.length, d.length, sent.left]).toEqual([0, 9, 0]);
});
it('gives back the page that a large buffer is filled from, once all of it has gone up', () => {
  const up: number[] = [], device = { createBuffer: () => ({}), queue: { writeBuffer: (_to: unknown, _at: number, from: ArrayBuffer, start: number, n: number) => { up.push(new Uint8Array(from, start, n)[0]!); } } } as unknown as Device; inPieces({ backend: { device } }, true);
  const b = device.createBuffer({ size: 3 << 20, usage: 8 | 32, mappedAtCreation: true }), page = b.getMappedRange(); new Uint8Array(page).fill(7); b.unmap(); expect(up).toEqual([7, 7, 7]); expect(page.byteLength).toBe(0);
});
