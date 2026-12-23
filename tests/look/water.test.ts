import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Lamp } from '../../src/look/parts/shape';
import { lampsIn, puddles } from '../../src/look/water';

const lamp = (x: number, kind: Lamp['kind']): Lamp => ({ at: [x, 2, 0], colour: [1, .5, .2], power: 40, reach: 8, kind });
const seen = (mesh: { onBeforeRender: THREE.Object3D['onBeforeRender'] }, x: number): void => { const camera = new THREE.PerspectiveCamera(); camera.position.set(x, 2, 0); camera.updateMatrixWorld(); (mesh.onBeforeRender as unknown as (r: null, s: null, c: THREE.Camera) => void)(null, null, camera); };

test('puddles are two triangles each and lie level, facing up', () => {
  const g = puddles([[0, 0, 1, .5, 0], [5, 5, 1, .5, 90]], [lamp(0, 'lamp')], { y: 3, phone: true }).geometry; expect(g.index!.count).toBe(12);
  const p = g.attributes.position!, i = g.index!, v = (k: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(p as THREE.BufferAttribute, i.getX(k));
  for (let k = 0; k < i.count; k += 3) expect(v(k + 1).sub(v(k)).cross(v(k + 2).sub(v(k))).y).toBeGreaterThan(0);
});
test('water without a lamp, or with fewer than it could hold, is no fault', () => { for (const lamps of [[], [lamp(0, 'sign')]]) { const lying = lampsIn(lamps, { phone: false }); expect(() => seen({ onBeforeRender: lying.follow }, 0)).not.toThrow(); } });
