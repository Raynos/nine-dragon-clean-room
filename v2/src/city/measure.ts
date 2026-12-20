/**
 * How much of a maze is each District? Counted from the plan's own lines, so a new plan can be held against an
 * old one: node v2/src/city/measure.mjs. What each number means is said beside it.
 */
import { centroid, distXZ, inPoly, minWidth, polyDist, samplePath } from './geom';
import { CityQuery } from './query';
import type { CityPlan, DistrictId, Link, Place, Street, Vec3 } from './types';

export interface Measure {
  readonly id: DistrictId; readonly n: number; readonly name: string;
  /** Streets drawn by hand, and back lanes grown between them. */
  readonly streets: number; readonly lanes: number; readonly metres: number;
  /** Street ends that meet no street, place, way out or ride. */
  readonly deadEnds: number;
  /** Spots where a walker has three ways on or more; places count as one. */
  readonly junctions: number;
  /** Climbs and descents of a storey (3.5 m) or more without a break, over all its streets. */
  readonly levels: number;
  /** Metres of street, on average, that a walker sees ahead before it turns out of sight. */
  readonly sight: number;
  /** Places, and those wider than 12 m at their narrowest. */
  readonly places: number; readonly wide: number;
  /** Ways over the District's edge: on foot, and by hook, ladder, updraft, drop or one hop of a ride. */
  readonly onFoot: number; readonly other: number;
  /** For each District next to it: turns over 45 degrees, and junctions passed, on the shortest way from the middle, climbs and drops included, rides not. */
  readonly next: readonly { readonly id: DistrictId; readonly n: number; readonly turns: number; readonly choices: number; readonly metres: number }[];
}

const STEP = 2, SEEN = 120;
const ride = (l: Link): boolean => l.kind === 'lift' || l.kind === 'train' || l.kind === 'cable-car';
const paved = (l: Link): boolean => l.kind === 'stairs' || l.kind === 'ramp' || l.kind === 'bridge';
interface Node { at: Vec3; way: string; home: DistrictId | null; out: { to: number; d: number }[] }

export function measure(plan: CityPlan): Measure[] {
  const q = new CityQuery(plan), streets = plan.districts.flatMap((d) => d.streets), places = plan.districts.flatMap((d) => d.places);
  const number = new Map(plan.districts.map((d) => [d.id, d.n]));
  const nodes: Node[] = [], line = new Map<string, number[]>(), middle = new Map<string, number>();
  const join = (a: number, b: number, d: number, both = true): void => { nodes[a].out.push({ to: b, d }); if (both) nodes[b].out.push({ to: a, d }); };
  const lay = (id: string, path: readonly Vec3[], home: DistrictId | null, way: 'both' | 'up' | 'down' = 'both'): number[] => {
    const ks = samplePath(path, STEP).map((at) => nodes.push({ at, way: id, home, out: [] }) - 1);
    ks.slice(1).forEach((b, i) => { const a = ks[i], d = gap(nodes[a].at, nodes[b].at); if (way !== 'down') join(a, b, d, way === 'both'); else join(b, a, d, false); });
    line.set(id, ks);
    return ks;
  };
  for (const s of streets) lay(s.id, s.path, s.district);
  for (const p of places) { const c = centroid(p.poly); middle.set(p.id, nodes.push({ at: [c[0], p.y, c[1]], way: p.id, home: p.district, out: [] }) - 1); }

  // ---- where ways meet. An arm is a direction to walk off in: two from the middle of a street, one from its end.
  interface Meet { at: Vec3; arms: Map<string, number>; homes: Set<DistrictId> }
  const meets: Meet[] = [];
  const meet = (at: Vec3, arms: readonly [string, number, DistrictId | null][]): void => {
    let m = meets.find((k) => distXZ(k.at, at) < 5 && Math.abs(k.at[1] - at[1]) < 2.5);
    if (!m) meets.push((m = { at, arms: new Map(), homes: new Set() }));
    for (const [id, n, home] of arms) { m.arms.set(id, Math.max(m.arms.get(id) ?? 0, n)); if (home) m.homes.add(home); }
  };
  const ended = (s: { path: readonly Vec3[] }, p: Vec3): boolean => [s.path[0], s.path[s.path.length - 1]].some((e) => gap(e, p) < 3);
  const touched = new Set<string>(), crossings: { a: DistrictId; b: DistrictId; at: Vec3 }[] = [];
  const end = (id: string, p: Vec3, path: readonly Vec3[]): void => { path.forEach((e, k) => { if ((k === 0 || k === path.length - 1) && gap(e, p) < 4) touched.add(`${id} ${k ? 1 : 0}`); }); };
  for (let i = 0; i < streets.length; i++) for (let j = i + 1; j < streets.length; j++) {
    const a = streets[i], b = streets[j], ka = line.get(a.id)!, kb = line.get(b.id)!, reach = Math.max(a.width, b.width) / 2 + 0.6; // (the paving of one comes to the middle of the other)
    let run: { d: number; x: number; y: number } | null = null;
    const done = (): void => {
      if (!run) return;
      const x = nodes[run.x].at, y = nodes[run.y].at;
      join(run.x, run.y, run.d);
      meet(x, [[a.id, ended(a, x) ? 1 : 2, a.district], [b.id, ended(b, y) ? 1 : 2, b.district]]);
      end(a.id, x, a.path); end(b.id, y, b.path);
      if (a.district !== b.district && !crossings.some((c) => gap(c.at, x) < 6)) crossings.push({ a: a.district, b: b.district, at: x });
      run = null;
    };
    for (const x of ka) {
      let best: { d: number; x: number; y: number } | null = null;
      for (const y of kb) { const d = distXZ(nodes[x].at, nodes[y].at); if (d < reach && Math.abs(nodes[x].at[1] - nodes[y].at[1]) < 1.6 && (!best || d < best.d)) best = { d, x, y }; }
      if (!best) done(); else if (!run || best.d < run.d) run = best;
    }
    done();
  }
  const mouths = new Map<string, number>();
  for (const p of places) for (const s of streets) {
    let inside = false, near = -1, best = Infinity;
    for (const k of [...line.get(s.id)!, -1]) {
      const at = k < 0 ? null : nodes[k].at, d = at && Math.abs(at[1] - p.y) < 1.6 ? polyDist(p.poly, at[0], at[2]) : Infinity;
      const now = d < s.width / 2 + 0.5;
      if (now) { if (d < best || near < 0) { best = d; near = k; } inside = true; }
      if (!now && inside) {
        join(near, middle.get(p.id)!, gap(nodes[near].at, nodes[middle.get(p.id)!].at));
        mouths.set(p.id, (mouths.get(p.id) ?? 0) + (ended(s, nodes[near].at) ? 1 : 2));
        end(s.id, nodes[near].at, s.path);
        inside = false; near = -1; best = Infinity;
      }
    }
    for (const [k, e] of [[0, s.path[0]], [1, s.path[s.path.length - 1]]] as const) if (Math.abs(e[1] - p.y) < 1.6 && polyDist(p.poly, e[0], e[2]) < s.width / 2 + 0.5) touched.add(`${s.id} ${k}`);
  }
  const at = (on: string, p: Vec3): number => {
    let best = middle.get(on) ?? -1, d = Infinity;
    for (const k of line.get(on) ?? []) { const g = gap(nodes[k].at, p); if (g < d) { d = g; best = k; } }
    return best;
  };
  const home = (on: string): DistrictId => on.split('/')[0] as DistrictId;
  const over: { a: DistrictId; b: DistrictId; foot: boolean; way: Link['way'] }[] = crossings.map((c) => ({ a: c.a, b: c.b, foot: true, way: 'both' }));
  for (const l of plan.links) {
    // (no ride is ever the way: see the plan's own rule)
    if (!ride(l)) {
      const ks = lay(l.id, l.path, null, l.way), a = at(l.a.on, l.a.at), b = at(l.b.on, l.b.at);
      if (a >= 0) join(a, ks[0], 1);
      if (b >= 0) join(b, ks[ks.length - 1], 1);
    }
    for (const e of [l.a, l.b]) {
      const s = streets.find((k) => k.id === e.on);
      if (s) { end(s.id, e.at, s.path); if (paved(l)) meet(e.at, [[s.id, ended(s, e.at) ? 1 : 2, s.district], [l.id, 1, null]]); }
      else if (paved(l)) mouths.set(e.on, (mouths.get(e.on) ?? 0) + 1);
    }
    if (home(l.a.on) !== home(l.b.on)) over.push({ a: home(l.a.on), b: home(l.b.on), foot: paved(l), way: l.way });
  }
  // (a street that ends at a ride's door is no dead end)
  for (const r of plan.rides) for (const s of r.stations) for (const t of streets) for (const k of line.get(t.id)!) if (gap(nodes[k].at, s.door) < 4) end(t.id, nodes[k].at, t.path);
  const forks = meets.filter((m) => [...m.arms.values()].reduce((x, y) => x + y, 0) >= 3 && !places.some((p) => Math.abs(p.y - m.at[1]) < 1.6 && inPoly(p.poly, m.at[0], m.at[2])));

  // ---- the shortest way from the middle of a District, through it alone, to the first ground of the next
  const way = (from: number, own: DistrictId, to: DistrictId): number[] | null => {
    const dist = new Map<number, number>([[from, 0]]), prev = new Map<number, number>(), open = new Set([from]);
    while (open.size) {
      let k = -1, d = Infinity;
      for (const o of open) if (dist.get(o)! < d) { d = dist.get(o)!; k = o; }
      open.delete(k);
      if (nodes[k].home === to) { const out = [k]; while (prev.has(out[0])) out.unshift(prev.get(out[0])!); return out; }
      for (const e of nodes[k].out) {
        const h = nodes[e.to].home;
        if (h !== null && h !== own && h !== to) continue;
        if (d + e.d < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, d + e.d); prev.set(e.to, k); open.add(e.to); }
      }
    }
    return null;
  };

  return plan.districts.map((d): Measure => {
    const main = d.places.find((p) => !p.back) ?? d.places[0];
    const longest = [...d.streets].filter((s) => !s.back).sort((a, b) => line.get(b.id)!.length - line.get(a.id)!.length)[0];
    const from = main ? middle.get(main.id)! : line.get(longest.id)![Math.floor(line.get(longest.id)!.length / 2)];
    const ways = over.filter((o) => o.a === d.id || o.b === d.id), near = [...new Set(ways.map((o) => (o.a === d.id ? o.b : o.a)))];
    const open = d.streets.filter((s) => !s.back);
    let seen = 0, looks = 0;
    for (const s of d.streets) for (const pts of [samplePath(s.path, STEP), samplePath(s.path, STEP).reverse()]) for (let k = 0; k + 1 < pts.length; k += 2) { seen += ahead(q, pts, k); looks++; }
    return {
      id: d.id, n: d.n, name: d.name, streets: open.length, lanes: d.streets.length - open.length,
      metres: Math.round(d.streets.reduce((s, t) => s + length(samplePath(t.path, STEP)), 0)),
      deadEnds: d.streets.reduce((s, t) => s + [0, 1].filter((k) => !touched.has(`${t.id} ${k}`)).length, 0),
      junctions: forks.filter((m) => m.homes.has(d.id)).length + d.places.filter((p) => (mouths.get(p.id) ?? 0) >= 3).length,
      levels: d.streets.reduce((s, t) => s + climbs(t), 0),
      sight: Math.round(seen / Math.max(1, looks)),
      places: d.places.length, wide: d.places.filter((p: Place) => minWidth(p.poly) > 12).length,
      onFoot: ways.filter((o) => o.foot).length, other: ways.filter((o) => !o.foot).length,
      next: near.flatMap((id) => {
        const path = way(from, d.id, id);
        if (!path) return [];
        const pts = path.map((k) => nodes[k].at);
        return [{ id, n: number.get(id)!, turns: turns(pts), choices: forks.filter((m) => pts.some((p) => gap(p, m.at) < 4)).length, metres: Math.round(length(pts)) }];
      }).sort((a, b) => a.n - b.n),
    };
  });
}

const gap = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const length = (p: readonly Vec3[]): number => p.slice(1).reduce((s, b, i) => s + gap(p[i], b), 0);
/** Climbs and descents of a storey or more without a break. */
function climbs(s: Street): number {
  let n = 0, run = 0;
  for (let i = 1; i < s.path.length; i++) {
    const d = s.path[i][1] - s.path[i - 1][1];
    if (Math.sign(d) !== Math.sign(run) && Math.abs(d) > 0.3) { if (Math.abs(run) >= 3.5) n++; run = d; } else run += d;
  }
  return n + (Math.abs(run) >= 3.5 ? 1 : 0);
}
/** Turns of more than 45 degrees in plan, each counted once, seen over 4 m of walking. */
function turns(pts: readonly Vec3[]): number {
  let n = 0, ref: number | null = null;
  for (let i = 0; i < pts.length; i++) {
    let j = i + 1;
    while (j < pts.length && distXZ(pts[i], pts[j]) < 4) j++;
    if (j >= pts.length) break;
    const h = Math.atan2(pts[j][0] - pts[i][0], pts[j][2] - pts[i][2]);
    if (ref === null) ref = h;
    else if (Math.cos(h - ref) < Math.SQRT1_2) { n++; ref = h; }
  }
  return n;
}
/** How far on the street stays in sight from its point k; from its end, straight on until something solid. */
function ahead(q: CityQuery, pts: readonly Vec3[], k: number): number {
  const eye: Vec3 = [pts[k][0], pts[k][1] + 1.6, pts[k][2]];
  const clear = (p: Vec3): boolean => {
    const n = Math.ceil(gap(eye, p));
    for (let t = 1; t < n; t++) if (q.at(eye[0] + ((p[0] - eye[0]) * t) / n, eye[1] + ((p[1] - eye[1]) * t) / n, eye[2] + ((p[2] - eye[2]) * t) / n).solid) return false;
    return true;
  };
  let far = 0;
  for (let i = k + 1; i < pts.length; i++) {
    if (!clear([pts[i][0], pts[i][1] + 1.2, pts[i][2]])) return Math.min(SEEN, far);
    far = gap(pts[k], pts[i]);
  }
  const a = pts[pts.length - 2], b = pts[pts.length - 1], l = distXZ(a, b) || 1;
  for (let t = 2; far < SEEN; t += 2) {
    const p: Vec3 = [b[0] + ((b[0] - a[0]) / l) * t, b[1] + 1.2, b[2] + ((b[2] - a[2]) / l) * t];
    if (!clear(p) || q.at(...p).solid) break;
    far = gap(eye, p);
  }
  return Math.min(SEEN, far);
}
