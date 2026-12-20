// Station shortcut. The old public stair stays available while both ends
// of t23 are locked. Restore the two motor gates from one persistent flag.
import type { Physics } from '../../core/physics';
import { SQUARE_Y } from '../../ground/atlas';

export const SERVICE_DOORS = [
  { x: 58, y: 11, z: 17.37 },
  { x: 58, y: 5, z: 34.41 },
] as const;

export function footbridge(phys: Physics, open: boolean): () => void {
  if (open) return () => {};
  const body = phys.addStatic(SERVICE_DOORS.map(({ x, y, z }) => ({
    x, y: SQUARE_Y + y + 1.946, z, hx: 1.751, hy: 1.946, hz: 0.08,
  })));
  return () => {
    for (let i = 0; i < SERVICE_DOORS.length; i++) body.collider(i).setEnabled(false);
  };
}
