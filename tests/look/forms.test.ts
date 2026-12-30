// A lot of props has its light forms behind the full ones in one index, each thing in its own place, and somebody who stands at the border sees no to and fro.
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { positionLocal } from 'three/tsl';
import { expect, test, vi } from 'vitest';
vi.mock('../../src/look/noise', () => ({ bakeNoise: () => new THREE.Texture() }));
const { PROPS, Props, propsMaterial } = await import('../../src/look/catalogue/catalogue'), { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
const { LIGHT, wearsLight } = await import('../../src/look/catalogue/forms'), { Green } = await import('../../src/look/green/green');
import type { Forms } from '../../src/look/catalogue/forms';

await MeshoptDecoder.ready; const set = new Props(PROPS, new Uint8Array(readFileSync(new URL('../../src/look/catalogue/market.bin', import.meta.url))), new THREE.Texture());
test('one prop shader follows successive catalogues, including a copy made for the luggage van', () => {
  const other = new THREE.Texture(), a = set.material(), b = propsMaterial(other), copy = b.clone();
  expect(a.customProgramCacheKey()).toBe(b.customProgramCacheKey());
  expect(propsMaterial(other, positionLocal).customProgramCacheKey()).not.toBe(a.customProgramCacheKey());
  expect(copy.map).toBe(other);
  const refs: { updateReference(s: unknown): unknown; updateValue(): void; node: { value: unknown } }[] = [];
  a.colorNode!.traverse((n) => { if ((n as unknown as { isMaterialReferenceNode?: boolean }).isMaterialReferenceNode) refs.push(n as never); });
  expect(refs.length).toBeGreaterThan(0);
  for (const [material, page] of [[a, set.picture], [b, other], [a, set.picture], [copy, other]] as const) {
    for (const n of refs) { n.updateReference({ material }); n.updateValue(); expect(n.node.value).toBe(page); }
  }
});
const names = (Object.keys(PROPS) as (keyof typeof PROPS)[]).filter((n) => PROPS[n].near.length > 1).slice(0, 2), box = (g: THREE.BufferGeometry, from: number, count: number): THREE.Box3 => { const b = new THREE.Box3(), i = g.index!, p = g.attributes.position!, v = new THREE.Vector3(); for (let k = from; k < from + count; k++) b.expandByPoint(v.fromBufferAttribute(p, i.getX(k))); return b; };

test('the light forms stand where the full ones do, and are far fewer triangles', () => {
  const g = new Green(); let full = 0; names.forEach((n, i) => { g.at([i * 30, 2, 5], i * 90, () => { full += set.put(g, n); }); });
  const { geometry } = set.mesh(g), forms = geometry.userData.forms as Forms; expect(forms.full).toBe(full * 3); expect(geometry.index!.count).toBe(forms.full + forms.light); expect(geometry.drawRange).toMatchObject({ start: 0, count: forms.full }); expect(forms.light).toBeLessThan(forms.full / 3);
  const a = box(geometry, 0, forms.full), b = box(geometry, forms.full, forms.light); expect(a.min.distanceTo(b.min)).toBeLessThan(.25); expect(a.max.distanceTo(b.max)).toBeLessThan(.25);
});
test('a lot that says itself how near it is, or has something else drawn into it, keeps what it has', () => {
  const g = new Green(); set.put(g, names[0]!, { near: 0 }); expect(set.mesh(g).geometry.userData.forms).toBeUndefined();
  const h = new Green(); set.put(h, names[0]!); const [a, b, c] = [0, 1, 2].map((k) => h.point([k, 0, 0], [0, 1, 0], 0, 0, [1, 1, 1], 1, 0, 0)); h.tri(a!, b!, c!); expect(set.mesh(h).geometry.userData.forms).toBeUndefined();
});
test('between the two borders it keeps the form it has', () => { const mid = (LIGHT.from + LIGHT.till) / 2; expect([wearsLight(0, true), wearsLight(mid, false), wearsLight(mid, true), wearsLight(LIGHT.from + 1, false)]).toEqual([false, false, true, true]); });
