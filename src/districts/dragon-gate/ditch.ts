// The ditch round the square's opening, a metre under the deck's railing. The ring's four columns cut it into four, and only the corner in the north-east has the iron steps up: from the others no floor leads on, and the
// arrow sent him over the inner edge, 18 m down on to the market's stair (mission 3, 25 December 2026). There he climbs back over the railing.
import type { Vec } from '../../core/hook';
import { BEAM, STEPS } from './opening';
import { FLOOR, WELL } from './plan';

/** m: how broad it is, and so far behind the railing he is led */ const BROAD = 1.7, BEHIND = 1.1, /** m: half a column, and he beside it */ COLUMN = 1.1;
export const OVER = 'Jump: up over the railing';
/** Where he gets up again from there, on the deck behind the railing beside him; null for whoever isn't in the ditch, or has the steps on his side of the columns */
export function outOfDitch(p: Vec): Vec | null {
  const [x0, x1, z0, z1] = WELL, w = p.x - x0, e = x1 - p.x, n = p.z - z0, s = z1 - p.z, near = Math.min(w, e, n, s);
  if (Math.abs(p.y - BEAM[1]) > 0.5 || near < -0.1 || near > BROAD) return null; if (p.x > STEPS.treads[0][0] - 0.1 && p.z < (z0 + z1) / 2) return null;
  /* (not at a column: it stands up to the deck there) */ const along = (v: number, a: number, b: number): number => { const m = (a + b) / 2; return Math.abs(v - m) < COLUMN ? m + Math.sign(v - m || 1) * COLUMN : v; }, x = along(p.x, x0, x1), z = along(p.z, z0, z1);
  return near === w ? { x: x0 - BEHIND, y: FLOOR, z } : near === e ? { x: x1 + BEHIND, y: FLOOR, z } : near === n ? { x, y: FLOOR, z: z0 - BEHIND } : { x, y: FLOOR, z: z1 + BEHIND };
}
