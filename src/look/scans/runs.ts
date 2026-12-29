// Only the rain distances for a scanned surface. Shape.point caps them
// at 60 m. The scan coordinates, the corners and their paint stay exact.
import * as THREE from 'three/webgpu';

export const RAIN_METRES = 65_535 / 1000;
const SHIFT_MM = 5_535;
export const RAIN_OFFSET = SHIFT_MM / 1000;

/** One vertex layout for the whole batch. Recheck after ordering too.
 *  New corners on the phone can come from an extrapolated face. */
export function fitsRain(parts: readonly { part: THREE.BufferGeometry; projected?: boolean }[]): boolean {
  for (const { part, projected } of parts) {
    const run = part.attributes.aRun;
    if (!run || run.itemSize !== 2 || run.normalized || 'isInterleavedBufferAttribute' in run ||
        !(run.array instanceof Float32Array) || run.count !== part.attributes.position?.count) return false;
    // Only admit signed distances when lighter() projected a previously
    // checked face. Authored negatives and unknown layouts stay in metres.
    const data = run.array, low = projected ? Math.fround(-RAIN_OFFSET) : 0;
    for (let i = 0; i < data.length; i++) {
      const value = data[i]!;
      if (!(value >= low && value <= 60)) return false;
    }
  }
  return parts.length > 0;
}

/** The batch copies its input immediately. Leave the metre values in
 *  place for sorting, later interpolation and a second visit. */
export function rainCopy(part: THREE.BufferGeometry, copy: () => void): void {
  const run = part.attributes.aRun!, data = run.array, packed = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) packed[i] = Math.round(data[i]! * 1000) + SHIFT_MM;
  part.setAttribute('aRun', new THREE.BufferAttribute(packed, 2, true));
  try { copy(); } finally { part.setAttribute('aRun', run); }
}
