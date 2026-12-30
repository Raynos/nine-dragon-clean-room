import type { Foe } from '../foes/foe';
import type { Floor } from '../core/physics';

/** Strength of the short, sharp return through a blade. Packed earth
 * damps it, while a steel handrail rings on after the weight is gone. */
export const rebound: Record<Floor,number> = {
  metal:1, tile:.8, stone:.67, wet:.48, wood:.32, dirt:.095,
};

/** Both the sound of a cut and what flies from it follow the same surface.
 *  The mirror and survey drones use the lookout's movement and faction. */
export function struckSurface(foe: Foe): 'machine' | 'plate' | 'cloth' {
  const family: string = foe.kind.family;
  if (family === 'machine' || foe.variant === 'drone' || foe.variant === 'archive_drone') return 'machine';
  return family === 'company' || family === 'visors' ? 'plate' : 'cloth';
}
