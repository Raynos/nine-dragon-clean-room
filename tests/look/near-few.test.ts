import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { LAMP } from '../../src/look/light/bake';
import { FEW, Near, SOFT, shares } from '../../src/look/light/near';

it('lets the nearest few of a long row burn, and none jumps as he goes along it', () => {
  expect(shares([1, 2, 3])).toEqual([1, 1, 1]);
  // lamps every 7 m along a street, and he walks past them 2 m off
  const row = Array.from({ length: 30 }, (_, i) => i * 7); let was: number[] | null = null;
  for (let x = 40; x < 90; x += 0.1) {
    const d = row.map((r, i) => ({ i, d: Math.hypot(r - x, 2) })).sort((a, b) => a.d - b.d), much = shares(d.map((q) => q.d)), now = row.map(() => 0); d.forEach((q, k) => { now[q.i] = much[k]!; });
    expect(now.filter((v) => v > 0).length).toBeLessThanOrEqual(FEW); expect(Math.max(...now)).toBe(1);
    if (was) for (const [i, v] of now.entries()) expect(Math.abs(v - was[i]!)).toBeLessThan(0.2 / SOFT + 1e-6); was = now;
  }
});
it('lets the right four burn when the list becomes another one while he stands still', () => {
  const list = (xs: readonly number[]): Float32Array => { const l = new Float32Array(xs.length * LAMP); xs.forEach((x, n) => { l.set([x, 3, 0, 8, 1, 1, 1], n * LAMP); }); return l; }, eye = new THREE.Vector3(0, 2, 0), power = new Float32Array(8).fill(1), near = new Near(list([]), () => undefined);
  const lit = (xs: readonly number[]): number[] => {
    near.set(list(xs)); near.few = xs.map((_, i) => i); near.follow(eye, 0.1, power); for (const n of xs.keys()) near.saw(n, new Float32Array(4096).fill(9)); for (let i = 0; i < 30; i++) near.follow(eye, 0.1, power);
    const d = (near as unknown as { data: THREE.Vector4[] }).data, out: number[] = []; for (let i = 0; i < d.length / 2; i++) if (d[i]!.w && d[i + d.length / 2]!.x > 0) out.push(d[i]!.x); return out.sort((a, b) => a - b);
  };
  expect(lit([1, 5, 9, 13, 20, 27, 34, 41])).toEqual([1, 5, 9, 13]); expect(lit([41, 34, 27, 20, 13, 9, 5, 1])).toEqual([1, 5, 9, 13]); expect(lit([30, 1, 5, 40, 9, 50, 13, 20])).toEqual([1, 5, 9, 13]);
});
