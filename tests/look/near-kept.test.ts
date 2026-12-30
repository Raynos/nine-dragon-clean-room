// A district of the city comes or goes, and the list of lamps is another one: whoever hangs in both burns on.
import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { LAMP } from '../../src/look/light/bake';
import { Near } from '../../src/look/light/near';

const list = (...xs: readonly number[]): Float32Array => { const l = new Float32Array(xs.length * LAMP); xs.forEach((x, n) => { l.set([x, 3, 0, 8, 1, 1, 1], n * LAMP); }); return l; }, eye = new THREE.Vector3(0, 2, 0), power = new Float32Array(8).fill(1);
/** how bright each burns, by where it hangs */
const burning = (near: Near): Record<number, number> => { const d = (near as unknown as { data: THREE.Vector4[] }).data, out: Record<number, number> = {}; for (let i = 0; i < d.length / 2; i++) if (d[i]!.w) { const v = d[i + d.length / 2]!.x; if (v || !(d[i]!.x in out)) out[d[i]!.x] = v; } return out; };
it('keeps the lamps of the old list alight in the new one, wherever they stand in it, and asks for their shade again', () => {
  const asked: number[][] = [], near = new Near(list(1, 2, 3), (l) => asked.push(l)); near.follow(eye, 0.1, power); for (const n of [0, 1, 2]) near.saw(n, new Float32Array(4096).fill(9)); for (let i = 0; i < 20; i++) near.follow(eye, 0.1, power);
  const before = burning(near); expect(before[2]).toBeGreaterThan(0.5); asked.length = 0;
  near.set(list(5, 3, 2)); near.follow(eye, 0.016, power); const after = burning(near);
  expect(after[2]).toBeCloseTo(before[2]!, 5); expect(after[3]).toBeCloseTo(before[3]!, 5); expect(after[5]).toBe(0); expect(after[1] ?? 0).toBe(0); expect([...asked.flat()].sort()).toEqual([0, 1, 2]);
});
it('keeps the first exact match when candidate addresses collide', () => {
  const near = new Near(list(1, 2), () => undefined);
  near.follow(eye, .1, power);
  const next = list(2, 1, 1, 2, 1);
  next[1] = 4; next[2] = -1;
  next[LAMP + 1] = 4; next[LAMP + 3] = 7;
  near.set(next);
  const { place } = near as unknown as { place: Map<number, number> };
  expect([...place.keys()].sort()).toEqual([2, 3]);
});
it('lets one lamp have a shade of its own, and gives every other lamp what was reckoned', () => {
  const asked: number[][] = [], near = new Near(list(1, 2, 3), (l) => asked.push(l)), seen = (n: number): number => { const { place, seen: s } = near as unknown as { place: Map<number, number>; seen: Uint16Array }; return THREE.DataUtils.fromHalfFloat(s[(place.get(n)! % 16) * 24]!); }, map = (v: number): Float32Array => new Float32Array(4096).fill(v);
  near.follow(eye, 0.1, power); for (const n of [0, 1, 2]) near.saw(n, map(2)); expect([0, 1, 2].map(seen)).toEqual([2, 2, 2]);
  near.shade(1, map(8)); expect([0, 1, 2].map(seen)).toEqual([2, 8, 2]); for (const n of [0, 1, 2]) near.saw(n, map(4)); expect([0, 1, 2].map(seen)).toEqual([4, 8, 4]);
  asked.length = 0; near.shade(1, null); expect(asked).toEqual([[1]]); near.saw(1, map(4)); expect(seen(1)).toBe(4);
});
it('burns a lamp whose shade is known as soon as it comes near, and waits for no answer', () => {
  const near = new Near(list(1, 300), () => undefined); near.follow(eye, 0.1, power); near.shade(1, new Float32Array(4096).fill(9)); near.move(1, 2, 3, 0); for (let i = 0; i < 20; i++) near.follow(eye, 0.1, power); expect(burning(near)[2]).toBeGreaterThan(0.5); expect(burning(near)[1]).toBe(0);
});
