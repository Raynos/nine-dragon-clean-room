// The controller walks the ramp. The soles meet the painted steel plates.
import type { Physics } from '../core/physics';
import { SQUARE_Y } from '../ground/atlas';
import { COVERED_ROAD, stairFlight } from '../look/street-plan';
import { M } from '../metrics';

const flights = COVERED_ROAD.stairs.map(s => ({ ...s, ...stairFlight(s) }));

function ramp(x: number, z: number, at: number, reach: number) {
  for (const f of flights) {
    if (z < f.z0 || z > f.z1) continue;
    const u = (x - f.x0) / f.step;
    if (u < 0 || u >= f.n || Math.abs(SQUARE_Y + f.y0 + u * f.rise - at) > reach) continue;
    return f;
  }
}

/** Centre the sole, not the ball, leaving room for the lip of the
 * next step. Never realign a foot after it has taken the weight. */
export function footfall(x: number, z: number, hint: number, yaw: number) {
  const d = Math.sin(yaw),
    centre = x - 0.058 * d;
  const f = ramp(centre, z, hint, 0.57);
  if (!f) return null;
  const i = Math.floor((centre - f.x0) / f.step);
  const top = f.x0 + (i + 1) * f.step;
  const room = 0.156 * Math.abs(d) + 0.052 * Math.abs(Math.cos(yaw)) + 0.013;
  const where = Math.sign(f.step) * Math.max(room, Math.abs(f.step) / 2);
  return { x: top - where + 0.058 * d, z };
}

/** The controller leaves its skin above every collider. Only the Square's
 * wet paving actually fills that gap. */
export function tread(phys: Physics, x: number, z: number, feet: number): number {
  const y = feet - M.bodySkin,
    top = y + 0.35;
  const hit = phys.cast(x, top, z, 0, -1, 0, 0.35 + M.groundSnap);
  // A ledge-side boot stays at standing level rather than chasing the drop.
  const at = hit && hit.ny > 0.68 && hit.t > 0.001 ? top - hit.t : y;
  const f = ramp(x, z, at, 0.022);
  if (f) return SQUARE_Y + f.y0 + (Math.floor((x - f.x0) / f.step) + 0.5) * f.rise + 0.002;
  return at + (Math.abs(at - SQUARE_Y) < 0.002 ? 0.029 : 0.002);
}
