// Where a name is. On the hand-built city the places say it themselves (ground/city.ts); until every District is built
// by hand, the tests of the later quests still ask the old plan. The story asks by role ('west-market:heart', quests/places.ts); the walker's own
// streets come with the names of the plan ('west-market/night-market', 'eighteen-steps/steps-down@0.2').
import { centroid, pathLength } from '../city/geom';
import { heldPlan } from '../city/held';
import type { DistrictId, Vec3 } from '../city/types';
import type { Vec } from '../core/hook';
import { G_WORLD, type Physics } from '../core/physics';
import type { HandCity } from '../ground/city';
import type { Nav } from '../foes/nav';
import { PLACES, type Where } from '../quests/places';

export type { Where };

interface Names { paths: Map<string, readonly Vec3[]>; spots: Map<string, Vec3>; names: Map<string, string> }
const NONE: Names = { paths: new Map(), spots: new Map(), names: new Map() };
let found: Names | null = null;
/** the names of the old plan, when it is held */
function old(): Names {
  const plan = heldPlan()?.PLAN;
  if (found || !plan) return found ?? NONE;
  const { paths, spots, names } = (found = { paths: new Map(), spots: new Map(), names: new Map() });
  for (const d of plan.districts) {
    for (const s of d.streets) { paths.set(s.id, s.path); names.set(s.id, s.name); }
    for (const p of d.places) { const c = centroid(p.poly); spots.set(p.id, [c[0], p.y, c[1]]); names.set(p.id, p.name); }
  }
  for (const r of plan.rides) for (const s of r.stations) { spots.set(s.id, s.door); names.set(s.id, s.name); }
  return found;
}

let hand: HandCity | null = null;
/** the game is played on this hand-built city from now on; null: on the old plan */
export function standOn(city: HandCity | null): void { hand = city; }
export const handCity = (): HandCity | null => hand;

/** the plan's own name for it */
export const placeOf = (w: string): string => (hand ? w : (PLACES as Record<string, string>)[w] ?? w);
/** the District it lies in: a station belongs to its line, so there the role says */
export const districtOf = (w: string): DistrictId => { if (hand) return w.split(/[:/]/)[0] as DistrictId; const d = placeOf(w).split('/')[0]; return (d === 'monorail' ? w.split(':')[0] : d) as DistrictId; };
export const nameOf = (w: string): string => (hand ? hand.nameOf(w) : null) ?? old().names.get(placeOf(w).split('@')[0]) ?? w;
export const known = (w: string): boolean => (hand ? hand.pointOf(w) !== null : old().names.has(placeOf(w).split('@')[0]));

/** the point a name stands for, on the plan */
export function pointOf(w: string): Vec {
  if (hand) { const p = hand.pointOf(w); if (!p) throw new Error(`no such place in the hand-built city: ${w}`); return p; }
  const [id, part] = placeOf(w).split('@'), spot = old().spots.get(id), path = old().paths.get(id);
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

/** With nowhere to be: a point the open way, along the road they stand on, else wherever there is most room. Never a wall. */
export function openWay(p: Vec, phys: Physics): Vec {
  let on: { off: number; way: number } | null = null;
  for (const r of hand?.roads ?? []) for (let i = 0; i + 1 < r.path.length; i++) {
    const [a, b] = [r.path[i], r.path[i + 1]], dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[2]) * dz) / l2));
    const off = Math.hypot(p.x - a[0] - dx * t, p.z - a[2] - dz * t) + Math.abs(p.y - a[1] - (b[1] - a[1]) * t) * 3;
    if (off < 12 && (!on || off < on.off)) on = { off, way: Math.atan2(dx, dz) };
  }
  const room = (w: number): number => phys.cast(p.x, p.y + 1.6, p.z, Math.sin(w), 0, Math.cos(w), 80, G_WORLD)?.t ?? 80;
  // (a road runs both ways; off one, or where both ends of it are shut, all round)
  const road = on ? [on.way, on.way + Math.PI] : [], ways = road.some((w) => room(w) >= 10) ? road : Array.from({ length: 16 }, (_, n) => (n * Math.PI) / 8), way = ways.reduce((a, b) => (room(b) > room(a) + 0.5 ? b : a));
  return { x: p.x + Math.sin(way) * 10, y: p.y, z: p.z + Math.cos(way) * 10 };
}
