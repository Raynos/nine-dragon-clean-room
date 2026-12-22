// The ground a move needs under it, and the room over it.
import type { Vec } from '../core/hook';
import type { Physics } from '../core/physics';
import { M } from '../metrics';
import { fits } from '../move/feel-walls';

/** the floor straight under there, within a step of `y`; null: an edge */
export function floorAt(phys: Physics, x: number, y: number, z: number): number | null {
  const h = phys.cast(x, y + 0.6, z, 0, -1, 0, 1.4);
  return h ? y + 0.6 - h.t : null;
}
/** floor all the way, and nothing in the way of a body that goes through so high over it (m) */
export function free(phys: Physics, p: Vec, yaw: number, d: number, high = 0.9): boolean {
  const x = Math.sin(yaw), z = Math.cos(yaw);
  if (phys.sweepBall(M.bodyRadius * 0.8, p.x, p.y + high, p.z, x, 0, z, d) < d) return false;
  for (let s = Math.min(0.5, d); s <= d + 0.01; s += 0.5) if (floorAt(phys, p.x + x * s, p.y, p.z + z * s) === null) return false;
  return true;
}
/** how far it is from here, that way, to the other side of something with room under it and none over it; null: no such thing */
export function under(phys: Physics, p: Vec, yaw: number, far: number): number | null {
  const x = Math.sin(yaw), z = Math.cos(yaw), low = M.bodyRadius + 0.06;
  // it begins within a step or two of him, or it is a dodge and not a slide
  if (phys.sweepBall(M.bodyRadius * 0.8, p.x, p.y + 1.35, p.z, x, 0, z, 2.4) >= 2.4) return null;
  const clear = phys.sweepBall(M.bodyRadius * 0.9, p.x, p.y + low, p.z, x, 0, z, far);
  let met = false;
  for (let s = 0.4; s <= clear; s += 0.2) {
    const y = floorAt(phys, p.x + x * s, p.y, p.z + z * s);
    if (y === null) return null;
    const stands = fits(phys, p.x + x * s, y + M.bodySkin, p.z + z * s);
    if (!stands) met = true; else if (met) return s + 0.25;
  }
  return null;
}
