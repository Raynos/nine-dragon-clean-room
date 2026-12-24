import { float, vec4 } from 'three/tsl';
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { plainShadows } from '../../src/render/plain-shadows';

interface Nodes { colorNode: unknown; positionNode: unknown }
/** three's own way to a shadow's nodes, without a graphics chip */
const gives = (): ((m: THREE.Material) => Nodes) => {
  const kind = (THREE as unknown as { Renderer: { prototype: { _getShadowNodes(m: THREE.Material): Nodes } } }).Renderer.prototype, r = { _getShadowNodes: kind._getShadowNodes, _cacheShadowNodes: new WeakMap(), shadowMap: {} };
  plainShadows(r); return (m) => r._getShadowNodes(m);
};
const painted = (o: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardNodeMaterial => { const m = new THREE.MeshStandardNodeMaterial(o); m.colorNode = vec4(.2, .3, .4, 1); return m; };

it('leaves a solid thing\'s paint out of its shadow, and keeps where it stands', () => {
  const m = painted(), at = float(1); (m as unknown as { positionNode: unknown }).positionNode = at; const is = gives()(m); expect(is.colorNode).toBeNull(); expect(is.positionNode).toBe(at);
});
it('keeps what cuts a thing out: its picture and paint with an alpha test, and a mask', () => {
  expect(gives()(painted({ alphaTest: .5 })).colorNode).not.toBeNull(); expect(gives()(painted({ alphaToCoverage: true })).colorNode).not.toBeNull();
  const m = painted(); (m as unknown as { maskNode: unknown }).maskNode = float(1).greaterThan(0); expect(gives()(m).colorNode).not.toBeNull();
});
it('gives the same nodes each time, or every picture would ask for a new shader, and new ones when the material has changed', () => {
  const g = gives(), m = painted(), first = g(m); expect(g(m)).toBe(first); m.needsUpdate = true; expect(g(m)).not.toBe(first);
});
it('notices a material that is cut out only later', () => { const g = gives(), m = painted(); expect(g(m).colorNode).toBeNull(); m.alphaTest = .5; expect(g(m).colorNode).not.toBeNull(); });
