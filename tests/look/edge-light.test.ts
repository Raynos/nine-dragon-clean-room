// The edge light (src/rides/edge-light.ts) on materials that everybody shares.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { EdgeLight } from '../../src/rides/edge-light';

const body = (m: THREE.Material): THREE.Group => new THREE.Group().add(new THREE.Mesh(new THREE.BufferGeometry(), m));
/** what the shader is given for this mesh: every number that is asked for mesh by mesh */
const asked = (m: THREE.MeshStandardNodeMaterial, object: THREE.Object3D): unknown[] => { const all: unknown[] = [], frame = new THREE.NodeFrame(); frame.object = object; m.outputNode!.traverse((n) => { const u = n as unknown as { isUniformNode?: boolean; updateType?: string; value: { toArray?(): number[] }; update(f: THREE.NodeFrame): void }; if (u.isUniformNode && u.updateType === 'object') { u.update(frame); all.push(u.value.toArray?.() ?? u.value); } }); return all; };

it('goes into a material once, however many places and bodies it lights', () => {
  const m = new THREE.MeshStandardNodeMaterial(), first = new EdgeLight(), him = body(m); first.on(him); const node = m.outputNode;
  first.on(him); first.on(body(m)); for (let i = 0; i < 5; i++) new EdgeLight().on(body(m)); expect(m.outputNode).toBe(node);
});
it('gives each body its own light, and none to whoever has none', () => {
  const m = new THREE.MeshStandardNodeMaterial(), a = new EdgeLight(), b = new EdgeLight(), one = body(m), two = body(m), bare = body(m); a.level.value = 0.25; b.level.value = 0.75; a.on(one, { behind: 2 }); b.on(two);
  const of = (g: THREE.Group): unknown[] => asked(m, g.children[0]!); expect(of(one)).toContain(0.25); expect(of(one)).not.toContain(0.75); expect(of(two)).toContain(0.75);
  expect(of(one)).toContainEqual([2, 0]); expect(of(two)).toContainEqual([1, 0]); expect(of(bare).filter((v) => typeof v === 'number' && v > 0)).toEqual([]);
});
