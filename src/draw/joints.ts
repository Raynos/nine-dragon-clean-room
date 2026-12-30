import { InterleavedBuffer, InterleavedBufferAttribute } from 'three/webgpu';

// Every vertex has four bone addresses. Three widens separate integer
// attributes to four words on WebGPU. A stride of four bytes is already
// aligned. Use the native uint8x4 (or uint16x4 on a larger rig) instead.
export function joints(bones: number[] | Uint8Array | Uint16Array): InterleavedBufferAttribute {
  const array = bones instanceof Uint8Array ? bones : bones.some(x => x > 255)
    ? (bones instanceof Uint16Array ? bones : new Uint16Array(bones))
    : new Uint8Array(bones);
  return new InterleavedBufferAttribute(new InterleavedBuffer(array, 4), 4, 0);
}
