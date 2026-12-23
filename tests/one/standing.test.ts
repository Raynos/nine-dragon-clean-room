// Whoever waits under the floor (src/one/standing.ts) comes up as he went down.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { YIP_BODY } from '../../src/foes/bosses/yip-body';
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

describe('somebody who only sits or stands there', () => {
  const lens = (z: number, fov = 46): THREE.PerspectiveCamera => { const c = new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 500); c.position.set(0, 1.6, z); c.updateMatrixWorld(true); return c; };
  const moved = (idle: THREE.PerspectiveCamera | null, more: (s: Standing) => void = () => {}): number => {
    const s = new Standing(new THREE.Scene(), FEI, { x: 0, z: 0, facing: 0 }); s.idle = idle; more(s); let n = 0; const { body } = s, was = body.update; body.update = (dt, st) => { n++; was.call(body, dt, st); }; for (let i = 0; i < 60; i++) s.draw(1 / 60); return n;
  };
  it('moves in every picture from close by, more seldom from afar, hardly ever outside the picture', () => { expect([null, lens(5), lens(12), lens(24), lens(50), lens(-6)].map((c) => moved(c))).toEqual([60, 60, 30, 20, 12, 5]); });
  it('moves in every picture before a long lens, and when he walks or speaks', () => { expect(moved(lens(24, 12))).toBe(60); expect(moved(lens(24), (s) => s.goes(9, 9, 0))).toBe(60); expect(moved(lens(24), (s) => { s.speaks = () => true; })).toBe(60); });
});

describe('somebody whose outfit has extra pieces', () => {
  const at = { x: 0, z: 0, facing: 0 }, { fittings, ...plain } = YIP_BODY;
  it('wears them in a scene too: Captain Yip stood in the hall without hers', () => {
    const all = new Standing(new THREE.Scene(), YIP_BODY, at).body.triangles; expect(fittings).toBeDefined(); expect(all).toBeGreaterThan(new Standing(new THREE.Scene(), plain, at).body.triangles);
    // (a scene that hands them over itself, as some do, gets the same body and not two sets of them)
    expect(new Standing(new THREE.Scene(), YIP_BODY, at, { parts: { fittings } as never }).body.triangles).toBe(all);
  });
});
