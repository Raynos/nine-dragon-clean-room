// Ground to step aside onto, felt out of the real colliders: no wall on the way, nothing to climb, and nothing that stands
// about. A table is lower than an arm, so one look at the far end is not enough: the way there is felt foot by foot.
import type { Physics } from '../core/physics';
import type { Feel } from './crowd';

/** how far apart the feet are put (m), how much higher or lower the next may be (a stair's step is 0.17, a kerb 0.15, a bench 0.46), and what they want free round them where they come to stand */
const FOOT = 0.25, RISE = 0.3, ROOM = 0.25;

export const footing = (phys: Physics): Feel => (a, x, z) => {
  const dx = x - a.x, dz = z - a.z, l = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(l / FOOT));
  const under = (px: number, pz: number, y: number): number | null => { const h = phys.cast(px, y + 1, pz, 0, -1, 0, 1 + RISE); return h && h.t > 1 - RISE && h.ny > 0.7 ? y + 1 - h.t : null; };
  let y: number | null = a.y;
  for (let i = 1; i <= n && y !== null; i++) y = under(a.x + (dx * i) / n, a.z + (dz * i) / n, y);
  // (on the way there every foot of it is asked about in turn: only a whole step needs the rest)
  if (y === null || l < FOOT) return y;
  const ux = dx / l, uz = dz / l;
  if (phys.cast(a.x, a.y + 0.9, a.z, ux, 0, uz, l + 0.3)) return null;
  for (const [i, k] of [[ux, uz], [-uz, ux], [uz, -ux]]) if (under(x + i * ROOM, z + k * ROOM, y) === null) return null;
  return y;
};
