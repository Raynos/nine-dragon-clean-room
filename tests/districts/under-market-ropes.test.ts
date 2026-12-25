// The endless ropes under the Night Market are left out of the picture as a whole when their room is hidden: so nothing on them may ever leave it.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { moving } from '../../src/districts/under-market/rope';

it('no tray, wheel or bowl ever leaves the room it says it stays in', () => {
  const { group, draw, end } = moving(), m = new THREE.Matrix4(), box = new THREE.Box3(); let looked = 0;
  for (let k = 0; k < 400; k++) {
    draw(0.17); for (const o of group.children as THREE.InstancedMesh[]) {
      const room = o.userData.room as THREE.Box3; o.geometry.computeBoundingBox(); expect(o.frustumCulled).toBe(true);
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); if (Math.abs(m.determinant()) < 1e-6) continue; box.copy(o.geometry.boundingBox!).applyMatrix4(m); looked++; if (!room.containsBox(box)) throw new Error(`${group.children.indexOf(o)}, number ${i}: ${JSON.stringify(box)} is not in ${JSON.stringify(room)}`); }
    }
  }
  expect(looked).toBeGreaterThan(1000); end();
});
