import type { Vec } from '../core/hook';
import type { Physics } from '../core/physics';

/** The highest step in metres. A kerb is fine, a stool, bench or table is too high. */
export const RISE = 0.4;
/** The floor at x, z for whoever comes from there. A wall, a drop or too high a step blocks the move. */
export function footing(phys: Pick<Physics, 'cast' | 'below'>, from: Vec, x: number, z: number): number | null {
  const y = from.y + 0.9, dx = x - from.x, dz = z - from.z, d = Math.hypot(dx, dz);
  if (d > 0.02 && phys.cast(from.x, y, from.z, dx / d, 0, dz / d, d + 0.25)) return null;
  const hit = phys.below(x, y, z, 1.7);
  return hit && y - hit.t - from.y <= RISE ? y - hit.t : null;
}
