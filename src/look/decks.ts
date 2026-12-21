import type { Box3 } from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { PlacePart } from './place';

// Only solid pieces of floor after the builder has cut out every stair and
// grate. The metal threads over an opening never count as an opaque deck.
export function decks(parts: readonly PlacePart[]): PlacePart[] {
  return parts.filter(p => (p.shade === 'floor' || p.shade === 'slab') &&
    !p.ghost && !p.soft && !p.rot && !p.drum && p.mark === undefined && p.home === undefined &&
    p.hx > 2 && p.hz > 2 && p.hy > .065 && p.hy < 1);
}

/** Every line from the eye to the box must meet the same opaque rectangle.
 * Test both heights of the box. A rim, a seam or a sight line through a
 * stairwell keeps the piece in the scene. */
export function underDeck(eye: Vec, box: Box3, slabs: readonly PlacePart[]): boolean {
  const { min, max } = box;
  if (eye.y < max.y + .5) return false;
  const left = min.x - eye.x, right = max.x - eye.x, near = min.z - eye.z, far = max.z - eye.z;
  for (const p of slabs) {
    const top = p.y + p.hy;
    if (top < max.y + .04 || top > eye.y - .4) continue;
    const a = (eye.y - top) / (eye.y - min.y), b = (eye.y - top) / (eye.y - max.y);
    if (eye.x + Math.min(a * left, b * left) > p.x - p.hx + .1 &&
        eye.x + Math.max(a * right, b * right) < p.x + p.hx - .1 &&
        eye.z + Math.min(a * near, b * near) > p.z - p.hz + .1 &&
        eye.z + Math.max(a * far, b * far) < p.z + p.hz - .1) return true;
  }
  return false;
}
