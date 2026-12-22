// Whoever waits under the floor (src/one/standing.ts) comes up as he went down.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { FEI } from '../../src/one/m4/folk';
import { Standing } from '../../src/one/standing';

describe('somebody who waited under the floor', () => {
  it('keeps a head that the lens never leaves out: Foreman Wu sat there without one', () => {
    const s = new Standing(new THREE.Scene(), FEI, { x: 0, z: 0, facing: 0 }), head = new THREE.Mesh(), other = new THREE.Mesh(); head.frustumCulled = false; s.body.group.add(head, other);
    const flags = (): boolean[] => { const all: boolean[] = []; s.body.group.traverse((o) => { all.push(o.frustumCulled); }); return all; }, was = flags();
    s.hide(true); s.hide(true); expect(flags()).not.toContain(true);
    s.hide(false); expect(flags()).toEqual(was); expect([head.frustumCulled, other.frustumCulled]).toEqual([false, true]);
  });
});
