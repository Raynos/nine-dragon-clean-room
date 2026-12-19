// Where a name is, on today's plan. The story asks by role ('west-market:heart', quests/places.ts); the walker's own
// streets come with the names of the plan ('west-market/night-market', 'eighteen-steps/steps-down@0.2').
import { centroid, pathLength } from '../city/geom';
import { PLAN } from '../city/plan';
import type { DistrictId, Vec3 } from '../city/types';
import type { Vec } from '../core/hook';
import type { Nav } from '../foes/nav';
import { PLACES, type Where } from '../quests/places';

export type { Where };

const paths = new Map<string, readonly Vec3[]>(), spots = new Map<string, Vec3>(), names = new Map<string, string>();
for (const d of PLAN.districts) {
  for (const s of d.streets) { paths.set(s.id, s.path); names.set(s.id, s.name); }
  for (const p of d.places) { const c = centroid(p.poly); spots.set(p.id, [c[0], p.y, c[1]]); names.set(p.id, p.name); }
}
for (const r of PLAN.rides) for (const s of r.stations) { spots.set(s.id, s.door); names.set(s.id, s.name); }

/** the plan's own name for it */
export const placeOf = (w: string): string => (PLACES as Record<string, string>)[w] ?? w;
/** the District it lies in: a station belongs to its line, so there the role says */
export const districtOf = (w: string): DistrictId => { const d = placeOf(w).split('/')[0]; return (d === 'monorail' ? w.split(':')[0] : d) as DistrictId; };
export const nameOf = (w: string): string => names.get(placeOf(w).split('@')[0]) ?? w;
export const known = (w: string): boolean => names.has(placeOf(w).split('@')[0]);

/** the point a name stands for, on the plan */
export function pointOf(w: string): Vec {
  const [id, part] = placeOf(w).split('@'), spot = spots.get(id), path = paths.get(id);
  if (spot) return { x: spot[0], y: spot[1], z: spot[2] };
  if (!path) throw new Error(`no such place: ${w}`);
  let run = pathLength(path) * Math.min(1, Math.max(0, Number(part ?? 0.5)));
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (run <= l || i + 2 === path.length) { const t = l ? Math.min(1, run / l) : 0; return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t }; }
    run -= l;
  }
  return { x: path[0][0], y: path[0][1], z: path[0][2] };
}
/** and the ground there that a body can stand on: a landmark or a stall may have the very middle */
export function groundOf(w: string, nav: Nav): Vec {
  const p = pointOf(w);
  for (const r of [2, 6, 14]) { const n = nav.nearest(p, r); if (n) return n; }
  return p;
}
