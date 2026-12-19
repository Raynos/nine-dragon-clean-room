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
  /** who sits or stands together talks together: the same number */
  circle: number;
  /** m/s on an ordinary day */
  pace: number;
  /** where they stop, in turn, and for how long (s). One stop alone: they stay there */
  stops: { spot: Spot; secs: number }[];
  /** from each stop to the next, and from the last to the first */
  walks: Walk[];
  /** for who stays: somewhere else to be when there is trouble */
  refuge: Walk | null;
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
  let circles = 0;
  const live = (role: Role, voice: StreetVoiceId, stops: Resident['stops'], pace = 1.15, circle = ++circles): Resident => {
    const r: Resident = { id: `${district}/${role}-${residents.length}`, role, voice, seed: 1 + Math.floor(rng.next() * 1e6), circle, pace: pace * rng.range(0.9, 1.12), stops, walks: [], refuge: null };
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
    const c = ++circles;
    who.forEach((v, i) => { if (all[i]) live('doer', v, [{ spot: all[i], secs: Infinity }], 1.15, c); });
    joins.push(...all.slice(who.length));
  }
  // ---- people who sit together, a little turned to each other
  for (const [i, m] of of('bench').slice(0, life.benches).entries()) {
    const who = life.circles[i % life.circles.length], half = (who.length - 1) / 2, s = who.flatMap((_, k) => spot(m, (k - half) ** 2 * 0.12, (k - half) * 0.95, -(k - half) * 0.75, 'sit') ?? []), c = ++circles;
    if (s.length === who.length) who.forEach((v, k) => live('sitter', v, [{ spot: s[k], secs: Infinity }], 1.15, c));
  }

  // ---- and who walks between it all
  for (const m of of('shelter', 'street').slice(0, 60)) { const s = spot(m, 0, 0, rng.range(-0.5, 0.5), 'stand'); if (s) visits.push(s); }
  rng.shuffle(visits);
  const round = (porter: boolean): void => {
    const n = porter ? 2 : rng.int(3, 4), far = porter ? 30 : 12, walks: Walk[] = [], first = joins.length ? joins.pop()! : visits.splice(Math.max(0, visits.findIndex((s) => s.dry)), 1)[0];
    if (!first) return;
    const stops = [first];
    for (let miss = 0; stops.length < n && miss < 6;) {
      const last = stops[stops.length - 1], i = visits.findIndex((s) => away(s, last) > far && away(s, last) < far + 34 && away(s, first) < 46);
      if (i < 0) break;
      const next = visits.splice(i, 1)[0], way = walk(nav, last, next, stalls);
      if (way) { walks.push(way); stops.push(next); } else { visits.push(next); miss++; }
    }
    // (nobody is out in the rain with nowhere to go)
    const home = stops.length > 1 && stops.some((s) => s.dry) ? walk(nav, stops[stops.length - 1], first, stalls) : null;
    if (!home) { visits.push(...stops); return; }
    live(porter ? 'porter' : 'stroller', porter ? 'porter' : rng.pick(life.walkers), stops.map((s) => ({ spot: s, secs: porter ? rng.range(6, 14) : rng.range(12, 45) })), porter ? 1.5 : 1.15).walks = [...walks, home];
  };
  const count = (r: Role): number => residents.filter((x) => x.role === r).length;
  for (let k = 0; k < 60 && count('stroller') < life.strollers; k++) round(false);
  for (let k = 0; k < 30 && count('porter') < life.porters; k++) round(true);
  // those who stay have somewhere to run to
  const ends = residents.flatMap((r) => (r.walks.length ? r.stops.map((s) => s.spot) : []));
  for (const r of residents) if (!r.walks.length) {
    const from = r.stops[0].spot;
    for (const to of ends.filter((s) => away(s, from) > 18 && away(s, from) < 45).sort((a, b) => Math.abs(away(a, from) - 30) - Math.abs(away(b, from) - 30)).slice(0, 8)) if ((r.refuge = walk(nav, from, to, stalls))) break;
  }
  return { district, stalls, residents, heart: heart && { x: heart.x, y: heart.y, z: heart.z } };
}

/** how far a point is inside a stall and the body's width round it: 0 outside */
export function within(s: Stall, x: number, z: number, body = 0.35): number {
  const dx = x - s.x, dz = z - s.z, sin = Math.sin(s.face), cos = Math.cos(s.face), out = dx * sin + dz * cos, side = Math.abs(dx * cos - dz * sin);
  return side > STALL.long / 2 + body || out < -body || out > STALL.deep + body ? 0 : STALL.deep + body - out;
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
