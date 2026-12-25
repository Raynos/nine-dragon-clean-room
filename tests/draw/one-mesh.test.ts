// Many small pieces in one draw (src/draw/one-mesh.ts).
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { OneMesh } from '../../src/draw/one-mesh';

const own = (m: OneMesh): THREE.BufferAttribute[] => [m.mesh.geometry.index!, ...Object.values(m.mesh.geometry.attributes) as THREE.BufferAttribute[]];
it('sends its buffers only when a piece comes or goes, and then only that piece', () => {
  const m = new OneMesh(new THREE.MeshBasicMaterial(), { vertices: 1000, indices: 1000, name: 'boxes' }), box = new THREE.BoxGeometry(); m.put('a', box); for (const a of own(m)) a.clearUpdateRanges(); const was = own(m).map((a) => a.version);
  // (three's WebGPU renderer sends a dynamic one in every picture)
  expect(own(m).map((a) => a.usage)).toEqual(own(m).map(() => THREE.StaticDrawUsage));
  m.put('b', box); expect(own(m).every((a, i) => a.version > was[i]!)).toBe(true); expect(m.mesh.geometry.index!.updateRanges).toEqual([{ start: 36, count: 36 }]); expect(m.triangles).toBe(24);
});
