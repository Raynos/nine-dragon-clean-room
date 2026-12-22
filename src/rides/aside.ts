// The step he is made to take out of the way of something that comes down on him, or shuts from the side: a steel door, a storm
// door, a board of a water wheel. A ride by itself only waits for whoever has nowhere to go (core/rides.ts).
import { toCar, type Ride } from '../core/rides';
import { BODY_C, M } from '../metrics';
import type { Climber } from '../move/climber';
import { freeWay } from '../move/feel-walls';

const DT = M.tick, TALL = 2 * BODY_C;
/** how long before a leaf is at his hat he starts to go (s), and how fast he goes at the most (m/s) */
export const ASIDE = { before: 0.6, pace: 4.5, room: 0.06 } as const;
/**
 * A leaf comes at him: from over his head, or from the side with nothing behind him but the other one. He steps out of its way, to
 * the side he is nearer to, or the other one if there is no room on that. Before the rides move. True while he is made to.
 */
export function aside(r: Ride, h: Climber, down: boolean): boolean {
  if (r.at !== null || r.v <= 0 || h.dead) return false;
  const { pose, prev } = r.cars[0], l = toCar(pose, h.pos), { hx, hz } = r.spec.car, clear = hz + M.bodyRadius + ASIDE.room;
  if (Math.abs(l.z) >= clear || Math.abs(l.x) > hx + M.bodyRadius + (down ? 0 : r.v * ASIDE.before)) return false;
  // (how long until it is at him: over his head, or beside him)
  const gap = down ? -l.y - TALL : Math.abs(l.x) - hx - M.bodyRadius; if (down && (l.y > -0.8 || pose.y >= prev.y)) return false; if (gap > r.v * ASIDE.before) return false;
  const c = Math.cos(pose.yaw), s = Math.sin(pose.yaw), going = h.vel.x * s + h.vel.z * c, first = Math.abs(going) > 1 ? Math.sign(going) : Math.sign(l.z) || 1;
  for (const way of [first, -first]) {
    const need = clear - l.z * way; if (freeWay(h.place.phys, h.pos, s * way, 0, c * way, need) < need - 0.02) continue;
    const step = Math.min(need, ASIDE.pace * DT); h.carry({ x: h.pos.x + s * way * step, y: h.pos.y, z: h.pos.z + c * way * step }, 0); return true;
  }
  return false;
}
