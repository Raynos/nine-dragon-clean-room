import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import type { GridNav } from '../../foes/nav';
import { M } from '../../metrics';
import { floorRound } from '../floor';
import type { WorkPoint } from '../rooms/street/work';

// Every street fight room has a clear centre at least 5.6 by 4.8 m.
// WorkPoint.facing points INTO the room. The public spot is 1.2 m
// outside the threshold, even when two doors face one another.
export const REACH = 1.9;
const RADIUS = 3.5;

export function onFloor(q: WorkPoint, p: Vec): boolean {
  const x = p.x - q.at.x, z = p.z - q.at.z, h = p.y - q.at.y;
  const s = Math.sin(q.facing), c = Math.cos(q.facing);
  const depth = Math.hypot(q.door.x - q.at.x, q.door.z - q.at.z) - 1.2;
  // A dodge can put his shoulder against either solid side wall. Keep
  // that in play, but stop inside the sill, before he can leave the room.
  return h >= -.38 && h <= 1.72 && Math.abs(x * c - z * s) <= RADIUS &&
    Math.abs(x * s + z * c) <= depth - .22;
}

export interface Start { at: Vec; facing: number; nav: GridNav }

/** Only on accepting a bout. Feel the live collision floor, including
 * its headroom and the path between the two people, after streaming. */
export function ready(fight: Fight, q: WorkPoint): Start | null {
  const { hero, phys } = fight, h = hero.pos;
  if (!hero.grounded || !onFloor(q, h) || !fight.ready(q.at)) return null;
  const nav = floorRound(phys, q.at, RADIUS, 1.6);
  if (!nav || !nav.nearest(h, .55)) return null;
  const s = Math.sin(q.facing), c = Math.cos(q.facing);
  // Leave the person who walked in where they stand. Start near the
  // far boards if there is room. Somebody at the boards can turn round.
  for (const [side, deep] of [[0, 1.55], [1.55, .65], [-1.55, .65], [0, -1.3]]) {
    const at = nav.nearest({ x: q.at.x + deep * s + side * c, y: q.at.y, z: q.at.z + deep * c - side * s }, .42);
    if (!at || !fight.ready(at) || Math.abs(at.y - q.at.y) > .14 || !onFloor(q, at)) continue;
    const dx = h.x - at.x, dz = h.z - at.z;
    if (Math.hypot(dx, dz) < 1.48 || !nav.lineClear(at, h) ||
        !fight.clear({ ...h, y: h.y + 1.2 }, { ...at, y: at.y + 1.2 })) continue;
    if (phys.holds(M.bodyRadius, { ...at, y: at.y + 1.53 })) continue;
    if (fight.foes.some(f => f.alive && Math.hypot(f.pos.x - at.x, f.pos.y - at.y, f.pos.z - at.z) < 1.2)) continue;
    return { at, facing: Math.atan2(dx, dz), nav };
  }
  return null;
}
