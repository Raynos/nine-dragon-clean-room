// A phone looks at the lighter form from close by as well: what is thin has to be there, and a flat side has to lie flat.
import * as THREE from 'three/webgpu';
import { beforeAll, expect, it } from 'vitest';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { cut, inOrder, lighter, range, ready, type Ordered } from '../../src/look/far/hand-over';

beforeAll(ready);
const thing = (...all: THREE.BufferGeometry[]): THREE.BufferGeometry => { const g = mergeVertices(mergeGeometries(all.map((a) => { const b = a.index ? a.toNonIndexed() : a; b.deleteAttribute('uv'); return b; }))); return g; };
/** the least that a corner on a side which looks along an axis looks that way */
const smeared = (o: Ordered): number => { const { attributes: { position: p, normal: n }, index } = o.geometry as unknown as { attributes: Record<string, THREE.BufferAttribute>; index: THREE.BufferAttribute }, [from, many] = range(o, 24), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(); let least = 1;
  for (let t = from; t < from + many; t += 3) { const v = [0, 1, 2].map((k) => index.getX(t + k)); a.fromBufferAttribute(p!, v[0]!); b.fromBufferAttribute(p!, v[1]!).sub(a); c.fromBufferAttribute(p!, v[2]!).sub(a); b.cross(c); if (b.lengthSq() < 1e-4) continue; b.normalize(); if (Math.max(Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)) < .99) continue; for (const i of v) least = Math.min(least, m.fromBufferAttribute(n!, i).normalize().dot(b)); } return least; };
it('has the sticks in the pot when he stands before it, and is the same as `cut` from there on', () => {
  const g = thing(new THREE.BoxGeometry(6, 3, .3), new THREE.CylinderGeometry(.003, .003, .3, 6).translate(0, 0, 1)), all = inOrder(g), bare = cut(all, 24), some = lighter(all, 24);
  expect(range(bare, 2)[1]).toBe(range(all, 24)[1]); expect(range(some, 2)[1]).toBeGreaterThan(range(bare, 2)[1]); expect(range(some, 9)[1]).toBe(range(some, 2)[1]); expect(range(some, 13)[1]).toBe(range(bare, 13)[1]);
  for (const d of [24, 40, 64, 80, 200, 300]) expect(range(some, d)[1]).toBe(range(bare, d)[1]);
});
it('lets a flat side with soft edges lie flat, and leaves what is round round', () => {
  const box = inOrder(thing(new RoundedBoxGeometry(2, 3, .4, 3, .012))), was = smeared(cut(box, 24)), is = smeared(lighter(box, 24)); expect(was).toBeLessThan(.97); expect(is).toBeGreaterThan(.98);
  const pipe = inOrder(thing(new THREE.CylinderGeometry(.2, .2, 3, 48, 1, true))), a = cut(pipe, 24).geometry, b = lighter(pipe, 24).geometry; expect(b.attributes.position!.count).toBe(a.attributes.position!.count);
});
it('keeps each side\u2019s own pattern on it, to the centimetre, where the thinned form drew a neighbour\u2019s across it', () => {
  // (every side has its pattern in metres, and begins 10 m further on than the one before)
  const g = new RoundedBoxGeometry(2, 3, .4, 3, .012), p = g.attributes.position!, t = g.attributes.uv!, ways = [[2, 1], [2, 1], [0, 2], [0, 2], [0, 1], [0, 1]] as const, says = (side: number, at: (k: number) => number): [number, number] => [at(ways[side]![0]) + 10 * side, at(ways[side]![1])];
  for (const [side, { start, count }] of g.groups.entries()) for (let i = start; i < start + count; i++) t.setXY(i, ...says(side, (k) => p.getComponent(i, k)));
  const off = (o: Ordered): number => { const { attributes: a, index } = o.geometry, [from, many] = range(o, 0), v = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(); let most = 0;
    for (let i = from; i < from + many; i += 3) { const ids = [0, 1, 2].map((k) => index!.getX(i + k)); ids.forEach((j, k) => v[k]!.fromBufferAttribute(a.position as THREE.BufferAttribute, j)); n.crossVectors(v[1]!.clone().sub(v[0]!), v[2]!.clone().sub(v[0]!)); if (n.length() < .05) continue; n.normalize(); const c = n.toArray(), k = c.findIndex((x) => Math.abs(x) > .99); if (k < 0) continue; const side = k * 2 + (c[k]! > 0 ? 0 : 1);
      ids.forEach((j, q) => { const want = says(side, (m) => v[q]!.getComponent(m)); most = Math.max(most, Math.abs(a.uv!.getX(j) - want[0]), Math.abs(a.uv!.getY(j) - want[1])); }); } return most; };
  const box = inOrder(mergeVertices(g)); expect(off(box)).toBeLessThan(.001); expect(off(cut(box, 24))).toBeGreaterThan(1); expect(off(lighter(box, 24))).toBeLessThan(.011);
});
it('leaves a board its own paint, though the wall behind it lies two centimetres off', () => {
  const paints = (g: THREE.BufferGeometry, c: number[]): THREE.BufferGeometry => { g.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(Array.from({ length: g.attributes.position!.count }, () => c).flat()), 3)); return g; }, GREEN = [.2, .7, .3], BROWN = [.5, .3, .1];
  // (they hang together: the board's back corners are corners of the wall)
  const o = inOrder(thing(paints(new THREE.PlaneGeometry(4.8, 3.6, 6, 3), BROWN), paints(new THREE.BoxGeometry(1.6, 1.2, .02).translate(0, 0, .01), GREEN))), some = lighter(o, 24), { position: p, normal: n, aTint: t } = some.geometry.attributes, [from, many] = range(some, 24), at = [0, 1, 2].map(() => new THREE.Vector3()); let board = 0;
  for (let k = from; k < from + many; k += 3) { const v = [0, 1, 2].map((q) => some.geometry.index!.getX(k + q)); v.forEach((i, q) => at[q]!.fromBufferAttribute(p as THREE.BufferAttribute, i)); const area = at[1]!.clone().sub(at[0]!).cross(at[2]!.clone().sub(at[0]!)).length(); if (area < .1 || n!.getZ(v[0]!) < .9) continue; const front = at[0]!.z > .01; if (front) board++; for (const i of v) expect(t!.getY(i)).toBeCloseTo(front ? .7 : .3, 3); }
  expect(board).toBeGreaterThan(0);
});
