import type { Foe } from '../foes/foe';

/** Both the sound of a cut and what flies from it follow the same surface.
 *  The mirror and survey drones use the lookout's movement and faction. */
export function struckSurface(foe: Foe): 'machine' | 'plate' | 'cloth' {
  const family: string = foe.kind.family;
  if (family === 'machine' || foe.variant === 'drone' || foe.variant === 'archive_drone') return 'machine';
  return family === 'company' || family === 'visors' ? 'plate' : 'cloth';
}
