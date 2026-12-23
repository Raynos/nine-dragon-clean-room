// A district that comes in while he walks (src/zone/city/entering.ts): one new material in each picture, everything in at the end, and what its look hid stays hidden.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { upright } from '../../src/look/light/boxes';
import { zone } from '../../src/districts/west-market/zone';
import { Entering, bodiesFor } from '../../src/zone/city/entering';

test('one new material in each picture, and at the end all is as it was', () => {
  const a = new THREE.MeshBasicMaterial(), b = new THREE.MeshBasicMaterial(), known = new THREE.MeshBasicMaterial(), box = new THREE.BoxGeometry(), group = new THREE.Group(), mesh = (m: THREE.Material): THREE.Mesh => { const x = new THREE.Mesh(box, m); group.add(x); return x; };
  const all = [mesh(known), mesh(known), mesh(a), mesh(a), mesh(b)], hidden = mesh(b), whole = mesh(known); hidden.visible = false; whole.frustumCulled = false;
  const met = new WeakSet<THREE.Material>([known]), e = new Entering(group), seen = (): number => [...all, whole].filter((x) => x.visible).length, steps: number[] = []; expect(seen()).toBe(0);
  for (let i = 0; i < 20; i++) { const over = e.next(met); steps.push(seen()); if (over) break; }
  expect(steps).toEqual([3, 5, 6]); expect(all.every((x) => x.frustumCulled)).toBe(true); expect(whole.frustumCulled).toBe(false); expect(hidden.visible).toBe(false);
});
test('he is put there while it still comes in: all of it at once', () => {
  const group = new THREE.Group(), x = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); group.add(x); const e = new Entering(group); e.all(); expect(x.visible && x.frustumCulled).toBe(true); expect(e.next(new WeakSet())).toBe(true);
});
test('West Market needs as many bodies as its largest first band', () => { const need = bodiesFor(zone)!; expect(Object.values(need).reduce((a, b) => a + b, 0)).toBeGreaterThan(3); expect(Object.values(need).every((n) => n <= 3)).toBe(true); expect(bodiesFor({ camps: [] })).toBeNull(); expect(bodiesFor(null)).toBeNull(); });
test('boxes asked for again are the same, in whatever list', () => {
  const s = [{ x: 1, y: 2, z: 3, hx: 1, hy: 1, hz: 1 }, { x: 0, y: 0, z: 0, hx: 2, hy: 1, hz: .2, yaw: .6 }, { x: 5, y: 0, z: 0, hx: 1, hy: 1, hz: 1 }], fresh = (): typeof s => s.map((q) => ({ ...q }));
  const first = upright(s); expect(upright(s)).toEqual(first); expect(upright(s)).toEqual(upright(fresh())); expect(upright([s[2]!, s[1]!])).toEqual(upright([fresh()[2]!, fresh()[1]!]));
});
