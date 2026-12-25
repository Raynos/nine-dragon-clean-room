import type * as THREE from 'three/webgpu';

/**
 * The first `n` of each list have changed: only they go to the graphics card, and nothing goes while there are none.
 * The lists must not be marked DynamicDrawUsage: three.js sends a marked one whole in every picture, changed or not.
 */
export function sends(n: number, ...lists: readonly THREE.BufferAttribute[]): void {
  if (n > 0) for (const a of lists) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
}
