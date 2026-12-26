import { expect, test } from 'vitest';
import { Corners, Triangles } from '../../src/look/parts/rows';

test('corners lie in blocks, are read and changed at their place, and come out in one piece', () => {
  const all = new Corners(), n = 50_000; for (let k = 0; k < n; k++) { const b = all.room(), i = all.takes(); b.p.set([k, k + .5, -k], i * 3); b.s[i * 4] = k % 251; }
  expect(all.length).toBe(n); for (const k of [0, 31, 32, 95, 96, 40_000, n - 1, 20_000, 31, 3]) { const b = all.of(k), i = k - all.from; expect([...b.p.subarray(i * 3, i * 3 + 3)]).toEqual([k, k + .5, -k]); }
  all.of(40_000).p[(40_000 - all.from) * 3] = 7; const p = all.joins('p', new Float32Array(n * 3)), s = all.joins('s', new Uint8Array(n * 4)); expect([p[120_000], p[120_003], p.at(-2), s[4 * 252]]).toEqual([7, 40_001, n - .5, 1]);
  all.clears(); expect(all.length).toBe(0); all.room().p[0] = 4; all.takes(); expect([...all.joins('p', new Float32Array(3))]).toEqual([4, 0, 0]);
});
test('triangles too', () => {
  const all = new Triangles(); for (let k = 0; k < 50_000; k++) all.add(k, k + 1, k + 2); expect(all.length).toBe(150_000); for (const k of [0, 95, 96, 97, 120_000, 95, 1]) expect(all.at(k)).toBe(Math.floor(k / 3) + k % 3);
  const out = all.joins(new Uint32Array(150_000)); expect([out[120_000], out[149_999]]).toEqual([40_000, 50_001]); expect(all.length).toBe(0); all.add(1, 2, 3); expect([...all.joins(new Uint16Array(3))]).toEqual([1, 2, 3]);
});
test('while it is drawn nothing is copied: a block, once there, stays the same one', () => {
  const all = new Corners(), seen = new Set<unknown>(); let room = 0; for (let k = 0; k < 100_000; k++) { const b = all.room(); all.takes(); if (!seen.has(b)) { seen.add(b); room += b.size; } } expect(room).toBeLessThan(100_000 + 8192); expect(all.of(0)).toBe([...seen][0]);
});
