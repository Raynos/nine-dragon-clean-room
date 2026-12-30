import { DataUtils } from 'three/webgpu';

/** A half-float texture with the same rounding as Three. The stair lights
 * have nearly two million values but only two percent carry light. Read
 * the bits to skip positive zero while preserving negative zero. */
export function halfFloats(from: Float32Array): Uint16Array {
  const out = new Uint16Array(from.length);
  const bits = new Uint32Array(from.buffer, from.byteOffset, from.length);
  for (let i = 0; i < out.length; i++) if (bits[i]) out[i] = DataUtils.toHalfFloat(from[i]!);
  return out;
}
