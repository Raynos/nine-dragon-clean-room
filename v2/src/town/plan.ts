// Who lives in a District and what they do all day: its stalls, the spots people stand and sit at, and everybody's whole
// round, every step of it. It knows the place only by its marks (ground.ts), the District by its data (life.ts) and the
// ground by a Nav, so it does as well in a designed District as in a generated one. Worked out once, off the main thread
// (worker.ts): finding a way takes a tenth of a second, walking one takes nothing. The same people every time.
import type { Vec } from '../core/hook';
import { Rng } from '../core/rng';
import type { Nav } from '../foes/nav';
import type { HeroActionName } from '../hero/state';
import { STALL, type Mark } from './ground';
import type { Life } from './life';
import type { StreetVoiceId } from './lines';

export interface Spot { x: number; y: number; z: number; /** forward is (sin, cos), as the hero's */ face: number; kind: 'vendor' | 'customer' | 'sit' | 'stand'; dry: boolean; /** what is done here, if anything */ act?: { name: HeroActionName; every: number } }
export interface Stall { x: number; y: number; z: number; /** out from the back */ face: number; seed: number }
/** a way somebody walks: x, y, z and the metres walked so far, for every point */
export interface Walk { pts: Float32Array; length: number }
/** `doer`: one of those who do the District's own thing */
export type Role = 'vendor' | 'doer' | 'sitter' | 'stroller' | 'porter';
export interface Resident {
  id: string; role: Role; voice: StreetVoiceId; seed: number;
  /** m/s on an ordinary day */
  pace: number;
  /** Where they stop, in turn, and for how long (s): three places or more. The first is their own: a stall, a bench, a place before the temple. */
  stops: { spot: Spot; secs: number }[];
  /** from each stop to the next, and from the last to the first. None, if no way round was found: they stay where they are */
  walks: Walk[];
}
export interface TownPlan { district: string; stalls: Stall[]; residents: Resident[]; /** where the District's own thing goes on */ heart: Vec | null }

const away = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, (a.y - b.y) * 2, a.z - b.z);

export function planTown(district: string, marks: readonly Mark[], life: Life, nav: Nav): TownPlan {
  const rng = new Rng(`town ${district}`), stalls: Stall[] = [], residents: Resident[] = [], visits: Spot[] = [], joins: Spot[] = [];
  const of = (...kinds: Mark['kind'][]): Mark[] => { const l = marks.filter((m) => kinds.includes(m.kind)); return [...l.filter((m) => m.main), ...l.filter((m) => !m.main)]; };
  /** a spot so far out from a mark and so far to its side, turned from the way it faces */
  const spot = (m: Mark, out: number, side: number, turn: number, kind: Spot['kind'], act?: Spot['act']): Spot | null => {
    const sin = Math.sin(m.face), cos = Math.cos(m.face), g = nav.nearest({ x: m.x + sin * out + cos * side, y: m.y, z: m.z + cos * out - sin * side }, 0.5);
    return g && { x: g.x, y: g.y, z: g.z, face: m.face + turn, kind, dry: m.dry || m.kind === 'stall', ...(act && { act }) };
  };
  const live = (role: Role, voice: StreetVoiceId, stops: Resident['stops'], pace = 1.15): Resident => {
    const r: Resident = { id: `${district}/${role}-${residents.length}`, role, voice, seed: 1 + Math.floor(rng.next() * 1e6), pace: pace * rng.range(0.9, 1.12), stops, walks: [] };
    residents.push(r);
    return r;
  };

  // ---- the stalls, and what everybody here does
  for (const m of of('stall').slice(0, life.stalls)) {
    const v = spot(m, 0.5, 0, 0, 'vendor'), a = spot(m, STALL.deep + 0.5, -0.45, Math.PI, 'customer'), b = spot(m, STALL.deep + 0.5, 0.45, Math.PI, 'customer');
    if (!v || !a || !b) continue;
    stalls.push({ x: m.x, y: v.y, z: m.z, face: m.face, seed: rng.next() });
    live('vendor', life.sellers[(stalls.length - 1) % life.sellers.length], [{ spot: v, secs: Infinity }]);
    visits.push(a, b);
  }
  const { activity } = life, heart = of(activity.at)[0] ?? null;
  if (heart) {
    const { who, form, pose, act, every } = activity.people, n = who.length + activity.people.joins, all: Spot[] = [], ring = Math.max(1.6, (n * 1.1) / (2 * Math.PI));
    // rows of four, 1.7 m from man to man, so that there is a way between any two; the front row first
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n, row = Math.floor(i / 4), s = form === 'rows' ? spot(heart, 1.2 - row * 1.7, ((i % 4) - 1.5 + (row % 2 ? 0.4 : 0)) * 1.7, 0, pose, { name: act, every }) : spot(heart, Math.cos(a) * ring, Math.sin(a) * ring, Math.PI + a, pose, { name: act, every });
      if (s) all.push(s);
    }
    who.forEach((v, i) => { if (all[i]) live('doer', v, [{ spot: all[i], secs: Infinity }]); });
    joins.push(...all.slice(who.length));
  }
  // ---- people who sit together, a little turned to each other
  for (const [i, m] of of('bench').slice(0, life.benches).entries()) {
    const who = life.circles[i % life.circles.length], half = (who.length - 1) / 2, s = who.flatMap((_, k) => spot(m, (k - half) ** 2 * 0.12, (k - half) * 0.95, -(k - half) * 0.75, 'sit') ?? []);
    if (s.length === who.length) who.forEach((v, k) => live('sitter', v, [{ spot: s[k], secs: Infinity }]));
  }

  // ---- and where they go from there. Each spot is on three rounds: whoever finds somebody there walks on (crowd.ts)
  for (const m of of('shelter', 'street').slice(0, 60)) { const s = spot(m, 0, 0, rng.range(-0.5, 0.5), 'stand'); if (s) visits.push(s); }
  const free = rng.shuffle([1, 2, 3].flatMap(() => [...visits, ...joins]));
  /** a round from `first` over so many places more, each `far` m or a little more from the last */
  const round = (first: Spot, more: number, far: number): { stops: Spot[]; walks: Walk[] } | null => {
    const stops = [first], walks: Walk[] = [], used: Spot[] = [];
    for (let miss = 0; stops.length <= more && miss < 6;) {
      const last = stops[stops.length - 1], fits = (s: Spot): boolean => away(s, last) > far && away(s, last) < far + 34 && away(s, first) < 46 && !stops.includes(s);
      // home by another way than they left, so whatever happens on one side of them, there is the other to run to
      const other = (s: Spot): boolean => (s.x - first.x) * (stops[1].x - first.x) + (s.z - first.z) * (stops[1].z - first.z) < 0;
      let i = stops.length === more ? free.findIndex((s) => fits(s) && other(s)) : -1;
      if (i < 0) i = free.findIndex(fits);
      if (i < 0) break;
      const next = free.splice(i, 1)[0], way = walk(nav, last, next, stalls);
      used.push(next);
      if (way) { walks.push(way); stops.push(next); } else miss++;
    }
    // (nobody is out in the rain with nowhere to go)
    const last = stops[stops.length - 1], back = stops.length > 2 && stops.some((s) => s.dry);
    const home = !back ? null : first.kind === 'vendor' ? turned(walk(nav, first, last, stalls)) : walk(nav, last, first, stalls);
    free.push(...used.filter((s) => !home || !stops.includes(s)));
    return home && { stops, walks: [...walks, home] };
  };
  // who has a place of their own is mostly there, and sees to two things elsewhere
  for (const r of residents) {
    const w = round(r.stops[0].spot, 2, 8);
    if (!w) continue;
    r.stops = w.stops.map((spot, i) => ({ spot, secs: i ? rng.range(12, 30) : rng.range(170, 320) }));
    r.walks = w.walks;
  }
  const out = (role: Role, n: number): void => {
    for (let tries = 0, made = 0; made < n && tries < n * 3; tries++) {
      const i = Math.max(0, free.findIndex((s) => s.dry)), [first] = free.splice(i, 1);
      if (!first) return;
      const porter = role === 'porter', w = round(first, porter ? 2 : rng.int(2, 3), porter ? 24 : 12);
      if (!w) { free.push(first); continue; }
      live(role, porter ? 'porter' : rng.pick(life.walkers), w.stops.map((spot) => ({ spot, secs: porter ? rng.range(6, 14) : rng.range(12, 45) })), porter ? 1.5 : 1.15).walks = w.walks;
      made++;
    }
  };
  out('stroller', life.strollers);
  out('porter', life.porters);
  return { district, stalls, residents, heart: heart && { x: heart.x, y: heart.y, z: heart.z } };
}

/** how far a point is inside a stall and the body's width round it: 0 outside */
export function within(s: Stall, x: number, z: number, body = 0.35): number {
  const dx = x - s.x, dz = z - s.z, sin = Math.sin(s.face), cos = Math.cos(s.face), out = dx * sin + dz * cos, side = Math.abs(dx * cos - dz * sin);
  return side > STALL.long / 2 + body || out < -body || out > STALL.deep + body ? 0 : STALL.deep + body - out;
}
/** the same way, the other way: how a seller gets back in behind the counter */
function turned(w: Walk | null): Walk | null {
  if (!w) return null;
  const n = w.pts.length / 4, pts = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const k = (n - 1 - i) * 4; pts.set([w.pts[k], w.pts[k + 1], w.pts[k + 2], w.length - w.pts[k + 3]], i * 4); }
  return { pts, length: w.length };
}
/**
 * A whole walk, a point a metre, on the ground all the way and a little to the right, so two who meet pass each other;
 * round the stalls, and with no corners in it. Null: there is none without a drop, or none that keeps out of a stall.
 */
function walk(nav: Nav, from: Vec, to: Vec, stalls: readonly Stall[]): Walk | null {
  // who stands behind a counter comes out past its end
  const own = stalls.find((s) => Math.abs(s.y - from.y) < 1 && within(s, from.x, from.z, 0) > 0), pts: Vec[] = [{ ...from }];
  if (own) {
    const l = STALL.long / 2 + 0.5, door = [l, -l].map((k) => nav.nearest({ x: from.x + Math.cos(own.face) * k, y: from.y, z: from.z - Math.sin(own.face) * k }, 0.3)).find((p) => p);
    if (!door) return null;
    pts.push(door);
  }
  const start = pts.length;
  let a = pts[start - 1];
  const way = nav.path(a, to);
  if (!way || way.some((w) => w.drop)) return null;
  for (const b of [...way, to]) {
    const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l);
    for (let i = 1; i <= n; i++) {
      const t = i / n, p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
      const q = nav.nearest({ x: p.x - ((b.z - a.z) / l) * 0.45, y: p.y, z: p.z + ((b.x - a.x) / l) * 0.45 }, 0.9) ?? nav.nearest(p, 1.2);
      if (!q) return null;
      pts.push(q);
    }
    a = b;
  }
  pts.push({ x: to.x, y: to.y, z: to.z });
  const near = stalls.filter((s) => pts.some((p) => Math.abs(p.x - s.x) < 3 && Math.abs(p.z - s.z) < 3 && Math.abs(p.y - s.y) < 2));
  for (let turn = 0; turn < 8; turn++) for (let i = start; i + 1 < pts.length; i++) {
    let { x, y, z } = pts[i];
    if (turn) { x = (pts[i - 1].x + 2 * x + pts[i + 1].x) / 4; z = (pts[i - 1].z + 2 * z + pts[i + 1].z) / 4; }
    for (const s of near) {
      const d = Math.abs(y - s.y) < 2 ? within(s, x, z) : 0;
      if (d > 0) { x += Math.sin(s.face) * (d + 0.1); z += Math.cos(s.face) * (d + 0.1); }
    }
    pts[i] = nav.nearest({ x, y, z }, 0.9) ?? pts[i];
  }
  const out = new Float32Array(pts.length * 4);
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[Math.max(0, i - 1)], l = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
    if (i >= start && (l > 2.4 || Math.abs(p.y - q.y) > 1.4)) return null;
    if (i >= start) for (const k of [0.25, 0.5, 0.75, 1]) if (near.some((n) => within(n, q.x + (p.x - q.x) * k, q.z + (p.z - q.z) * k, 0) > 0 && Math.abs(n.y - p.y) < 2)) return null;
    s += l;
    out.set([p.x, p.y, p.z, s], i * 4);
  }
  return s > 1 ? { pts: out, length: s } : null;
}
