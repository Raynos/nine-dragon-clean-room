// Station shortcut. The old public stair stays available while both ends
// of t23 are locked. Restore the two motor gates from one persistent flag.
import type { Build } from '../build';
import type { Physics } from '../../core/physics';
import { SQUARE_Y } from '../../ground/atlas';

export const SERVICE_DOORS = [
  { x: 58, y: 11, z: 17.37 },
  { x: 58, y: 5, z: 34.41 },
] as const;

export const BRIDGE = [
  [16.8, 11], [22, 11], [33, 5], [35, 5],
] as const;

export function serviceCage(b: Build) {
  for (let i = 1; i < BRIDGE.length; i++) {
    const [z0, low] = BRIDGE[i - 1], [z1, high] = BRIDGE[i];
    const h = SQUARE_Y + low, j = SQUARE_Y + high;
    b.beam('metal', [58, h + 3.89, z0], [58, j + 3.89, z1], 3.5, 0.135);
    const n = Math.ceil(z1 - z0);
    for (const x of [56.302, 59.698]) for (let k = 0; k < n; k++) {
      const a = k / n, c = (k + 1) / n;
      b.box('metal', [x - 0.052, x + 0.052], [h + (j - h) * c, h + (j - h) * a + 3.91],
        [z0 + (z1 - z0) * a, z0 + (z1 - z0) * c], { ghost: true });
    }
  }
}

export function footbridge(phys: Physics, open: boolean): () => void {
  if (open) return () => {};
  const body = phys.addStatic(SERVICE_DOORS.map(({ x, y, z }) => ({
    x, y: SQUARE_Y + y + 1.946, z, hx: 1.751, hy: 1.946, hz: 0.08,
  })));
  return () => {
    for (let i = 0; i < SERVICE_DOORS.length; i++) body.collider(i).setEnabled(false);
  };
}
