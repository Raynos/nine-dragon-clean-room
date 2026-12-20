// The city as the map and the small map know it: the floors (map-shape.ts), the streets' names, the train's line and its
// stops, what stands out, and the Districts that are still shut, as the city's plan has them. All of it is read from the
// layouts and the plan when the first map is drawn, and nothing here is a number of the city's.
import PLAN from '../../../docs/v2/city-plan.json';
import { DISTRICTS, ORDER, RAIL } from '../ground/atlas';
import { PLATFORMS } from '../ground/stack-rail';
import type { HandCity } from '../ground/city';
import type { FlatData } from '../ground/flat-nav';
import { BEND, LINE, STOPS } from '../places/line';
import type { P3 } from '../places/build';
import { pieces, type Piece } from './map-shape';

/** a District: `first`, the level it opens at; `at`, the middle of it on its floor */
export interface Ward { readonly id: string; readonly name: string; readonly zh: string; readonly open: boolean; /** the levels it is for */ readonly first: number; readonly last: number; readonly at: P3; readonly box: { readonly min: P3; readonly max: P3 }; readonly line: string }
export interface Sight { readonly kind: string; readonly at: P3 }
export interface Atlas {
  readonly pieces: readonly Piece[];
  /** the open ones first: a piece's `zone` counts in this list */
  readonly wards: readonly Ward[];
  readonly roads: readonly { name: string; path: readonly P3[]; zone: number }[];
  /** the line as the train runs it, its bends rounded */
  readonly rail: readonly P3[];
  /** `on`: which point of the rail it is at */
  readonly stops: readonly { id: string; name: string; at: P3; on: number }[];
  readonly sights: readonly Sight[];
}

/** what a stranger would steer by, of all that is built: by the kind of its mark */
const SIGHTS = ['temple', 'grove', 'station-mouth', 'turning-sign', 'big-goldfish', 'giant-tooth', 'noodle-stall', 'dial', 'clock'];

/** a point every two metres, the corners cut as the train cuts them */
function rounded(path: readonly P3[], r: number): P3[] {
  const out: P3[] = [], mix = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], len = (a: P3, b: P3): number => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const run = (a: P3, b: P3): void => { const n = Math.max(1, Math.round(len(a, b) / 2)); for (let i = 0; i < n; i++) out.push(mix(a, b, i / n)); };
  let from = path[0];
  for (let i = 1; i + 1 < path.length; i++) {
    const p = path[i], a = mix(p, path[i - 1], Math.min(0.5, r / len(p, path[i - 1]))), b = mix(p, path[i + 1], Math.min(0.5, r / len(p, path[i + 1])));
    run(from, a);
    for (let k = 0; k < 6; k++) out.push(mix(mix(a, p, k / 6), mix(p, b, k / 6), k / 6));
    from = b;
  }
  run(from, path[path.length - 1]);
  out.push(path[path.length - 1]);
  return out;
}

/** The six playable places lead in mesh order. The remaining 25 are
 * reservations in the city's frame, never a source of navmesh targets. */
export function stackWards(city: Pick<HandCity, 'places'>): Ward[] {
  const { offset: [dx, dz], places } = PLAN.stack;
  const rows = places.map(d => {
    const district = ORDER.find(k => k === d.id);
    const id = district ? DISTRICTS[district].id : d.id;
    const p = city.places.find(a => a.id === id);
    const { min: [x,y,z], size: [w,h,l] } = d.box;
    const min: P3 = [x-dx, y, z-dz], max: P3 = [x+w-dx, y+h, z+l-dz];
    const heart: P3 = [x+w/2-dx, d.middle, z+l/2-dz];
    return { id, name: d.name, zh: d.zh, first: d.levels[0], last: d.levels[1],
      open: !!p, at: p?.spawn.at ?? heart, box: p?.box ?? {min, max}, line: d.landmark };
  });
  return [...city.places.map(p => rows.find(w => w.id === p.id)!), ...rows.filter(w => !w.open)];
}

function originalWards(city: HandCity, open: ReadonlySet<string>): Ward[] {
  const plan = new Map(PLAN.districts.map((d) => [d.id, d]));
  const ward = (id: string): Ward => {
    const d = plan.get(id)!, p = city.places.find((q) => q.id === id), min = d.box.min as unknown as P3, size = d.box.size;
    return { id, name: p?.name ?? d.name, zh: p?.zh ?? d.zh, open: !!p, first: d.levels[0], last: d.levels[1], at: d.heart as unknown as P3, box: p?.box ?? { min, max: [min[0] + size[0], min[1] + size[1], min[2] + size[2]] }, line: d.idea };
  };
  return [...city.places.map((p) => ward(p.id)), ...PLAN.districts.filter((d) => !open.has(d.id)).map((d) => ward(d.id))];
}

export function atlasOf(city: HandCity, floors: FlatData): Atlas {
  const open = new Set(city.places.map((p) => p.id));
  const wards = city.stack ? stackWards(city) : originalWards(city, open);
  const order = new Map(city.places.map((p, i) => [p as unknown, i])), zone = (x: number, y: number, z: number): number => order.get(city.at({ x, y, z })) ?? -1;
  const rail = rounded(city.stack ? RAIL.line : LINE, BEND);
  const stops: [string, { at: readonly number[] }][] = city.stack
    ? PLATFORMS.map((s) => [DISTRICTS[s.district].id, { at: s.at }]) : Object.entries(STOPS);
  return {
    pieces: pieces(floors, zone), wards, rail,
    roads: city.places.flatMap((p, i) => p.roads.map((r) => ({ name: r.name, path: r.path, zone: i }))),
    stops: stops.filter(([id]) => open.has(id)).map(([id, s]) => {
      const at = s.at as unknown as P3, off = (q: P3): number => Math.hypot(q[0] - at[0], q[1] - at[1], q[2] - at[2]);
      return { id, name: wards.find((w) => w.id === id)!.name, at, on: rail.reduce((b, q, i) => (off(q) < off(rail[b]) ? i : b), 0) };
    }),
    sights: [...city.builds.values()].flatMap((b) => b.marks.filter((m) => SIGHTS.includes(m.kind)).map(({ kind, at }) => ({ kind, at }))),
  };
}
