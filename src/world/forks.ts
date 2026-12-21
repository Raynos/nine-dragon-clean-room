/**
 * Where a way leaves a street it keeps the street's height until it is clear of the paving, and only then climbs
 * or drops. Drawn from middle line to middle line it would cut a trench through the street, or hang a ceiling in it.
 */
import { dist3 } from '../city/geom';
import type { CityPlan, Vec3 } from '../city/types';
import { isPaved } from './columns';

export interface Path { readonly id: string; readonly half: number; readonly path: readonly Vec3[]; readonly street: boolean; readonly back: boolean }
/** Two ways whose ends are this near in height meet. */
const MEET = 1.6;
/** A fork longer than this runs along its street: then it is the street's own business. */
const LONG = 16;
/** Height is caught up at this grade on top of the way's own. */
const CATCH = 0.3;
const STEP = 1;

export function planPaths(plan: CityPlan): Path[] {
  return [
    ...plan.districts.flatMap((d) => d.streets.map((s): Path => ({ id: s.id, half: s.width / 2, path: s.path, street: true, back: !!s.back }))),
    ...plan.links.filter(isPaved).map((l): Path => ({ id: l.id, half: l.width / 2, path: l.path, street: false, back: false })),
  ];
}

/** Every paved way by its id, its ends laid level with the streets they leave. */
export function forks(plan: CityPlan): Map<string, readonly Vec3[]> {
  const all = planPaths(plan), streets = all.filter((p) => p.street), out = new Map<string, readonly Vec3[]>();
  for (const p of all) {
    let path = p.path;
    for (let end = 0; end < 2; end++) {
      path = [...path].reverse();
      // (reversed once per turn: the last end first, then the first, and the path is the right way round again)
      const from = parent(p, path[0], streets);
      if (from) path = level(path, from);
    }
    out.set(p.id, path);
  }
  return out;
}

/** The street this end lies on, if it is the greater of the two. */
function parent(p: Path, at: Vec3, streets: readonly Path[]): Path | null {
  let best: Path | null = null;
  for (const s of streets) {
    if (s.id === p.id || (s.back && !p.back && p.street) || (best && s.half <= best.half)) continue;
    const n = beside(s.path, at);
    if (n.d > s.half || Math.abs(n.y - at[1]) > MEET) continue;
    // where two streets only meet end to end, neither crosses the other's paving
    if (p.street && !p.back === !s.back && s.half <= p.half && [s.path[0], s.path[s.path.length - 1]].some((e) => dist3(e, at) < 0.5)) continue;
    best = s;
  }
  return best;
}

function level(path: readonly Vec3[], street: Path): readonly Vec3[] {
  const pts = fine(path, LONG + 24);
  let k = 0, gone = 0;
  while (k < pts.length && gone < LONG) {
    const n = beside(street.path, pts[k]);
    if (n.d > street.half + 1 || Math.abs(n.y - pts[k][1]) > 6) break;
    if (k) gone += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][2] - pts[k - 1][2]);
    k++;
  }
  if (k === 0 || k >= pts.length - 2 || gone >= LONG) return path;
  const lift = beside(street.path, pts[k - 1]).y - pts[k - 1][1], far = Math.abs(lift) / CATCH;
  let run = 0;
  const out = pts.map((p, i): Vec3 => {
    if (i < k) return [p[0], beside(street.path, p).y, p[2]];
    run += Math.hypot(p[0] - pts[i - 1][0], p[2] - pts[i - 1][2]);
    return run < far ? [p[0], p[1] + lift * (1 - run / far), p[2]] : p;
  });
  // the far end is another street's: it stays where it is
  out[out.length - 1] = pts[pts.length - 1];
  return out;
}

/** The path with a point every STEP metres over its first `far` metres. */
function fine(path: readonly Vec3[], far: number): Vec3[] {
  const out: Vec3[] = [path[0]];
  let gone = 0;
  path.slice(1).forEach((b, i) => {
    const a = path[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.ceil(l / STEP));
    if (gone < far) for (let k = 1; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n]);
    out.push(b);
    gone += l;
  });
  return out;
}
/** Plan distance from a path, and its height at the nearest point. */
function beside(path: readonly Vec3[], p: Vec3): { d: number; y: number } {
  let d = Infinity, y = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz;
    const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / l2)) : 0;
    const e = Math.hypot(p[0] - a[0] - dx * t, p[2] - a[2] - dz * t), h = a[1] + (b[1] - a[1]) * t;
    // (a street may pass over itself: the turn at our height counts)
    if (e + Math.max(0, Math.abs(h - p[1]) - 3) * 2 < d) { d = e + Math.max(0, Math.abs(h - p[1]) - 3) * 2; y = h; }
  }
  return { d, y };
}
