// The index of what stands in the light's way: the same boxes in the same order as with a list for each cell, which is how it was until 23 December 2026.
import { expect, test } from 'vitest';
import { Boxes, upright } from '../../../src/look/light/boxes';

let seed = 5; const r = (k: number): number => ((seed = (seed * 16807) % 2147483647) / 2147483647) * k;
const STEP = 8, q = (v: number): number => Math.floor(v / STEP), box = (at: number, long: number): number[] => { const x = r(at) - at / 2, y = r(at), z = r(at) - at / 2; return [x, y, z, x + r(long), y + r(long), z + r(long)].map(Math.fround); /* (as they are kept) */ };
/** cell after cell, and in each the first box first; every box once */
function plainly(all: readonly number[][], s: readonly number[]): number[] {
  const out: number[] = [], [x0, y0, z0, x1, y1, z1] = s as [number, number, number, number, number, number];
  for (let i = q(x0); i <= q(x1); i++) for (let j = q(y0); j <= q(y1); j++) for (let k = q(z0); k <= q(z1); k++) all.forEach((b, n) => {
    if (out.includes(n) || q(b[0]!) > i || q(b[3]!) < i || q(b[1]!) > j || q(b[4]!) < j || q(b[2]!) > k || q(b[5]!) < k) return;
    if (b[0]! <= x1 && b[3]! >= x0 && b[1]! <= y1 && b[4]! >= y0 && b[2]! <= z1 && b[5]! >= z0) out.push(n);
  });
  return out;
}
test('it finds every box that touches a space, once each, and always in the same order', () => {
  // (so many cells that its table has to grow several times)
  const all = Array.from({ length: 1500 }, () => box(260, 26)), boxes = new Boxes(all.flat()); let found = 0;
  for (let n = 0; n < 40; n++) { const s = box(280, 70), is = boxes.near(...(s as [number, number, number, number, number, number])); expect(is).toEqual(plainly(all, s)); found += is.length; }
  expect(found).toBeGreaterThan(100);
});
test('every box is found from each of its cells, however often the table has grown', () => {
  const all = Array.from({ length: 6000 }, () => box(400, 20)), boxes = new Boxes(all.flat()), lost: number[] = [];
  all.forEach((b, n) => { for (let i = q(b[0]!); i <= q(b[3]!); i++) for (let j = q(b[1]!); j <= q(b[4]!); j++) for (let k = q(b[2]!); k <= q(b[5]!); k++) {
    const p = [i, j, k].map((c, e) => Math.min(b[e + 3]!, Math.max(b[e]!, c * STEP + 1e-6))) as [number, number, number]; if (!boxes.near(...p, ...p).includes(n)) lost.push(n);
  } });
  expect(lost).toEqual([]);
});
test('nothing stands there, or something very far out', () => {
  expect(new Boxes([]).near(-9, -9, -9, 9, 9, 9)).toEqual([]);
  const far = new Boxes([1, 1, 1, 2, 2, 2, 90000, 5, 5, 90001, 6, 6, -90000, 5, 5, -89999, 6, 6]);
  expect(far.near(0, 0, 0, 3, 3, 3)).toEqual([0]); expect(far.near(89999, 0, 0, 90002, 9, 9)).toEqual([1]); expect(far.near(-90001, 0, 0, -89998, 9, 9)).toEqual([2]);
});

test('a house turned in the plan is strips: the same ground, no hole in it, and far fewer than squares', () => {
  for (const [yaw, hx, hz] of [[0.02, 15, 12], [0.5, 19, 24], [Math.PI / 4, 6, 6], [2.6, 3, 20], [-1.2, 10, 2.2]] as const) {
    const all = upright([{ x: 5, y: 40, z: -7, hx, hy: 9, hz, yaw }]), n = all.length / 6, c = Math.cos(yaw), s = Math.sin(yaw); expect(n).toBeLessThanOrEqual(Math.ceil(2 * Math.min(hx * Math.abs(c) + hz * Math.abs(s), hx * Math.abs(s) + hz * Math.abs(c)))); expect(n).toBeLessThan(Math.ceil(2 * hx) * Math.ceil(2 * hz) / 3); let ground = 0;
    for (let o = 0; o < all.length; o += 6) { ground += (all[o + 3]! - all[o]!) * (all[o + 5]! - all[o + 2]!); expect([all[o + 1], all[o + 4]]).toEqual([31, 49]); } expect(ground / (4 * hx * hz)).toBeCloseTo(1, 1);
    for (let i = 0; i < 400; i++) {
      const a = r(2 * hx + 4) - hx - 2, b = r(2 * hz + 4) - hz - 2, x = 5 + a * c + b * s, z = -7 - a * s + b * c, deep = Math.min(hx - Math.abs(a), hz - Math.abs(b)); if (Math.abs(deep) < 0.75) continue;
      let held = false; for (let o = 0; o < all.length; o += 6) held ||= x >= all[o]! && x <= all[o + 3]! && z >= all[o + 2]! && z <= all[o + 5]!; expect(held, `${yaw}: ${a.toFixed(2)}, ${b.toFixed(2)}`).toBe(deep > 0);
    }
  }
});
