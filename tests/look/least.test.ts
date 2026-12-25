// A phone gets a wall only as fine as it is from some way off: fewer corners and triangles, and from there on the same picture.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { cut, inOrder, range, ready } from '../../src/look/far/hand-over';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

it('leaves out what is gone from there on, and draws the same from farther off', async () => {
  await ready(); const wall = new THREE.BoxGeometry(6, 3, .3), wire = new THREE.BoxGeometry(6, .01, .01).translate(0, 2, 1), pipe = new THREE.CylinderGeometry(.1, .1, 3, 48).translate(1, 0, 1), g = mergeGeometries([wall, wire, pipe]); g.deleteAttribute('uv');
  const all = inOrder(g), some = cut(all, 24); expect(some.geometry.attributes.position!.count).toBeLessThan(all.geometry.attributes.position!.count); expect(some.geometry.index!.count).toBeLessThan(all.geometry.index!.count);
  for (const d of [24, 40, 80, 200]) expect(range(some, d)[1]).toBe(range(all, d)[1]); expect(range(some, 0)[1]).toBe(range(all, 24)[1]);
});
