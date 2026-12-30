import type * as THREE from 'three/webgpu';

/** Bytes the first view of a buffer has to send. A street can share
 * vertices across meshes with different index buffers or draw ranges. */
export function uploadSize(o: THREE.Object3D, sent: WeakSet<object>, record: boolean): number {
  const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
  if (!g?.attributes || sent.has(g)) return 0;
  const counted = record ? sent : new Set<object>();
  if (record) sent.add(g);
  let n = 0;
  for (const a of [...Object.values(g.attributes), g.index]) {
    if (!a) continue;
    const buffer = 'isInterleavedBufferAttribute' in a ? a.data : a;
    if (sent.has(buffer) || counted.has(buffer)) continue;
    n += buffer.array?.byteLength ?? 0;
    counted.add(buffer);
  }
  return n;
}
