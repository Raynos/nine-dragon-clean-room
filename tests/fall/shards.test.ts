// A flat block bigger than the house was shown whole on the phone: 26 by 21 m, for half a minute
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { LONG, shards, type Shard } from '../../src/fall/shards';

const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(.3, .9, .3).normalize(), 1.1), q = { x: tilt.x, y: tilt.y, z: tilt.z, w: tilt.w };
/** the blocks a phone really made, three of them on edge */
const SEEN: Shard[] = [[20.6, 1.9, 26.5], [25.9, 1.5, 26.5], [19.6, .7, 19.7], [15.2, 8.2, 1.6], [.6, 11, 12], [9.9, .6, 11.5], [1.7, 5.5, 13.5]].map(([x, y, z]) => ({ x: 1, y: 2, z: 3, hx: x / 2, hy: y / 2, hz: z / 2, q }));
const longest = (list: Shard[]): number => 2 * Math.max(...list.flatMap((p) => [p.hx, p.hy, p.hz]));
/** how far the farthest corner of any piece sticks out of the block */
const out = (b: Shard, list: Shard[]): number => { const back = tilt.clone().invert(), v = new THREE.Vector3(), r = new THREE.Quaternion(); let far = -Infinity; for (const p of list) for (let k = 0; k < 8; k++) { v.set(k & 1 ? p.hx : -p.hx, k & 2 ? p.hy : -p.hy, k & 4 ? p.hz : -p.hz).applyQuaternion(r.set(p.q.x, p.q.y, p.q.z, p.q.w)); v.x += p.x - b.x; v.y += p.y - b.y; v.z += p.z - b.z; v.applyQuaternion(back); far = Math.max(far, Math.abs(v.x) - b.hx, Math.abs(v.y) - b.hy, Math.abs(v.z) - b.hz); } return far; };

it('no flat block is seen whole, and its pieces stay inside it; drawn as it is, it is (the broken example)', () => {
  for (const [n, b] of SEEN.entries()) {
    expect(longest([b])).toBeGreaterThan(LONG); const list = shards(b, n + 5); expect(longest(list)).toBeLessThanOrEqual(LONG * 1.45); expect(list.length).toBeGreaterThan(2); expect(list.length).toBeLessThan(140); expect(out(b, list)).toBeLessThan(.02);
    // (it still covers what it covered: he stands on the block, not on the pieces)
    const thin = Math.min(b.hx, b.hy, b.hz), layers = 2 * thin > 1.1 ? 2 : 1, area = (p: Shard): number => { const h = [p.hx, p.hy, p.hz].sort((x, y) => y - x); return h[0] * h[1]; }; expect(list.reduce((a, p) => a + area(p), 0) / area(b) / layers).toBeGreaterThan(.75);
  }
});
it('the same block gives the same pieces, another one others; what is small stays as it is', () => {
  expect(shards(SEEN[0], 7)).toEqual(shards(SEEN[0], 7)); expect(shards(SEEN[0], 7)).not.toEqual(shards(SEEN[0], 8)); const small = { ...SEEN[0], hx: 2.9, hz: 2.4, hy: .2 }; expect(shards(small, 7)).toEqual([small]);
});
