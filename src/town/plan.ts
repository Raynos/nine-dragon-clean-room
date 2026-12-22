// Who lives in a District and what they do all day: its stalls, the spots people stand and sit at, and everybody's whole
// round, every step of it. It knows the place only by its marks (ground.ts), the District by its data (life.ts) and the
// ground by a Nav, so it does as well in a designed District as in a generated one. Worked out once, off the main thread
// (worker.ts): finding a way takes a tenth of a second, walking one takes nothing. The same people every time.
import type { Vec } from '../core/hook';
import { Rng } from '../core/rng';
import type { Nav } from '../foes/nav';
import type { HeroActionName } from '../hero/state';
import type { Mark } from './ground';
import { STALL } from './stall';
import type { Life, Sound } from './life';
import type { Job } from './jobs';
import type { StreetVoiceId } from './lines';
import type { Kind } from './looks';
import type { Flock, Kite, Lane } from './spots';
import type { Piece } from './props';

export interface Spot { x: number; y: number; z: number; /** waves to the hero as soon as he is in sight */ greets?: boolean; /** forward is (sin, cos), as the hero's */ face: number; kind: 'vendor' | 'customer' | 'sit' | 'stand'; /** what they sit on, over the floor (m; 0.46 if it does not say) */ seat?: number; dry: boolean; /** something to look at from here, always */ see?: Vec; /** what is done here, if anything */ act?: { name: HeroActionName; every: number }; /** and what the hands are at */ job?: Job }
export interface Stall { x: number; y: number; z: number; /** out from the back */ face: number; seed: number }
/** a way somebody walks: x, y, z and the metres walked so far, for every point */
export interface Walk { pts: Float32Array; length: number }
/** `doer`: one of those who do the District's own thing */
export type Role = 'vendor' | 'doer' | 'sitter' | 'stroller' | 'porter' | 'runner' | 'watcher';
export interface Resident {
  id: string; role: Role; /** null: says nothing, as the children do */ voice: StreetVoiceId | null; seed: number;
  kind?: Kind;
  /** in their hands on the way */
  carries?: Job;
  /** s into their day when it begins; else it is anywhere */
  from?: number;
  /** m/s on an ordinary day */
  pace: number;
  /** Where they stop, in turn, and for how long (s): three places or more. The first is their own: a stall, a bench, a place before the temple. */
  stops: { spot: Spot; secs: number }[];
  /** from each stop to the next, and from the last to the first. None, if no way round was found: they stay where they are */
  walks: Walk[];
}
export interface TownPlan { /** what is in the air over it */ kites?: readonly Kite[]; birds?: readonly Flock[]; lanes?: readonly Lane[]; /** where a lion dances, and how wide */ lion: (Vec & { wide: number }) | null; /** what is heard from where */ sounds: { at: Vec; sound: Sound }[]; district: string; stalls: Stall[]; residents: Resident[]; /** where the District's own thing goes on */ heart: Vec | null; /** where its other things go on, as in Life.also */ also: (Vec | null)[]; /** what else stands about */ things: Piece[] }

/** paving that nobody's way goes through (m) */
interface Ring extends Vec { r: number }
const away = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, (a.y - b.y) * 2, a.z - b.z);

export function planTown(district: string, marks: readonly Mark[], life: Life, nav: Nav): TownPlan {
  const rng = new Rng(`town ${district}`), stalls: Stall[] = [], things: Piece[] = [], rings: Ring[] = [], residents: Resident[] = [], visits: Spot[] = [], joins: Spot[] = [];
  const of = (...kinds: Mark['kind'][]): Mark[] => { const l = marks.filter((m) => kinds.includes(m.kind)); return [...l.filter((m) => m.main), ...l.filter((m) => !m.main)]; };
  /** a spot so far out from a mark and so far to its side, turned from the way it faces */
  const spot = (m: Mark, out: number, side: number, turn: number, kind: Spot['kind'], act?: Spot['act'], job?: Job): Spot | null => {
    const sin = Math.sin(m.face), cos = Math.cos(m.face), at = { x: m.x + sin * out + cos * side, y: m.y, z: m.z + cos * out - sin * side }, g = m.kind === 'balcony' ? at : nav.nearest(at, 0.5);
    return g && { x: g.x, y: g.y, z: g.z, face: m.face + turn, kind, dry: m.dry || m.kind === 'stall', ...(act && { act }), ...(job && { job }) };
  };
  const live = (role: Role, voice: StreetVoiceId | null, stops: Resident['stops'], pace = 1.15): Resident => {
    const r: Resident = { id: `${district}/${role}-${residents.length}`, role, voice, seed: 1 + Math.floor(rng.next() * 1e6), pace: pace * rng.range(0.9, 1.12), stops, walks: [] };
    residents.push(r);
    return r;
  };

  // ---- the stalls, and what everybody here does
  for (const m of of('stall').slice(0, life.stalls)) {
    const sells = life.sellers[stalls.length % life.sellers.length], v = spot(m, 0.5, 0, 0, 'vendor', undefined, sells.job), a = spot(m, STALL.deep + 0.5, -0.45, Math.PI, 'customer'), b = spot(m, STALL.deep + 0.5, 0.45, Math.PI, 'customer');
    if (!v || !a || !b) continue;
    stalls.push({ x: m.x, y: v.y, z: m.z, face: m.face, seed: rng.next() });
    live('vendor', sells.voice, [{ spot: v, secs: Infinity }]);
    visits.push(a, b);
  }
  const hearts = [life.activity, ...life.also].map((activity): Mark | null => {
    const heart = of(activity.at)[0] ?? null, { who, lead, form, wide, pose, act, every, job } = activity.people, n = who.length + activity.people.joins, all: Spot[] = [], ring = wide ?? Math.max(1.6, (n * 1.1) / (2 * Math.PI));
    if (!heart) return null;
    const does = act && { name: act, every };
    // rows of four, 1.7 m from man to man, so that there is a way between any two; the front row first. A ring has gaps to
    // walk in by, a place in front for who leads it, and nobody's way goes through it
    for (let i = 0; i < n; i++) {
      const a = ((i + 1) * 2 * Math.PI) / (n + 1), row = Math.floor(i / 4), far = ring + (wide ? rng.range(-0.3, 0.5) : 0);
      const s = form === 'rows' ? spot(heart, 1.2 - row * 1.7, ((i % 4) - 1.5 + (row % 2 ? 0.4 : 0)) * 1.7, 0, pose, does, job) : spot(heart, Math.cos(a) * far, Math.sin(a) * far, Math.PI + a, pose, does, job);
      if (s) all.push(s);
    }
    if (wide) rings.push({ x: heart.x, y: heart.y, z: heart.z, r: wide - 1 });
    if (lead) {
      const s = spot(heart, ring, 0, Math.PI, 'stand', undefined, lead.job);
      if (s) { live('doer', lead.voice, [{ spot: s, secs: Infinity }]); if (lead.job === 'drum') things.push({ kind: 'drum', x: s.x - Math.sin(heart.face) * 0.62, y: s.y, z: s.z - Math.cos(heart.face) * 0.62, face: s.face, seed: 0 }); }
    }
    const own = form === 'ring' ? rng.shuffle(all) : all;
    who.forEach((v, i) => { if (own[i]) live('doer', v, [{ spot: own[i], secs: Infinity }]); });
    joins.push(...own.slice(who.length));
    return heart;
  });
  // ---- people who sit together, a little turned to each other
  for (const [i, m] of of('bench').slice(0, life.benches).entries()) {
    const who = life.circles[i % life.circles.length], half = (who.length - 1) / 2, s = who.flatMap((_, k) => spot(m, (k - half) ** 2 * 0.12, (k - half) * 0.95, -(k - half) * 0.75, 'sit') ?? []);
    if (s.length === who.length) who.forEach((v, k) => { live('sitter', v, [{ spot: s[k], secs: Infinity }]); things.push({ kind: 'stool', x: s[k].x - Math.sin(s[k].face) * 0.04, y: s[k].y, z: s[k].z - Math.cos(s[k].face) * 0.04, face: s[k].face, seed: rng.next() }); });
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
      const next = free.splice(i, 1)[0], way = walk(nav, last, next, stalls, rings);
      used.push(next);
      if (way) { walks.push(way); stops.push(next); } else miss++;
    }
    // (nobody is out in the rain with nowhere to go)
    const last = stops[stops.length - 1], back = stops.length > 2 && stops.some((s) => s.dry);
    const home = !back ? null : first.kind === 'vendor' ? walk(nav, first, last, stalls, rings) : walk(nav, last, first, stalls, rings);
    free.push(...used.filter((s) => !home || !stops.includes(s)));
    return home && { stops, walks: [...walks, first.kind === 'vendor' ? turned(home) : home] };
  };
  // who has a place of their own is mostly there, and sees to two things elsewhere
  for (const r of residents) {
    // (the drum goes on)
    if (r.stops[0].spot.job === 'drum') continue;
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
      Object.assign(live(role, porter ? 'porter' : rng.pick(life.walkers), w.stops.map((spot) => ({ spot, secs: porter ? rng.range(6, 14) : rng.range(12, 45) })), porter ? 1.5 : 1.15), { walks: w.walks, ...(porter && { carries: 'carry' as const }) });
      made++;
    }
  };
  out('stroller', life.strollers);
  out('porter', life.porters);
  // ---- who runs: one round, all of them on it, one behind the other. It begins as near the heart as it can
  for (const [n, c] of life.chases.entries()) {
    const at = hearts.find((h) => h), first = [...visits].filter((s) => s.kind !== 'customer').sort((a, b) => (at ? away(a, at) - away(b, at) : 0)).slice(n * 2, n * 2 + 14);
    let best: ReturnType<typeof round> = null;
    const length = (w: NonNullable<ReturnType<typeof round>>): number => w.walks.reduce((l, k) => l + k.length, 0);
    for (const f of first) { const w = round(f, c.stops - 1, c.far); if (w && w.stops.length === c.stops && (!best || length(w) < length(best))) best = w; if (w) free.push(...w.stops.slice(1)); }
    if (!best) continue;
    const { stops, walks } = best;
    c.who.forEach(({ kind, carries }, i) => Object.assign(live('runner', null, stops.map((spot) => ({ spot, secs: 0 })), 1), { walks, pace: c.pace, kind, from: 1000 - i * c.apart, ...(carries && { carries }) }));
  }
  // ---- and who looks down at it all
  for (const m of of('balcony').slice(0, life.balconies)) for (const side of rng.next() < 0.5 ? [0] : [-0.4, 0.4]) {
    const s = spot(m, 0, side, 0, 'stand', undefined, 'lean');
    if (s) live('watcher', rng.pick(life.walkers), [{ spot: s, secs: Infinity }]);
  }
  const at = hearts.map(pointAt), sounds = [life.activity, ...life.also].flatMap(({ sound }, i) => (at[i] ? [{ at: at[i], sound }] : []));
  return { district, stalls, residents, heart: at[0], also: at.slice(1), lion: life.activity.lion && at[0] ? { ...at[0], wide: life.activity.people.wide ?? 5 } : null, sounds, things };
}
const pointAt = (m: Mark | null): Vec | null => m && { x: m.x, y: m.y, z: m.z };

/** how far a point is inside a stall and the body's width round it: 0 outside */
export function within(s: Stall, x: number, z: number, body = 0.35): number {
  const dx = x - s.x, dz = z - s.z, sin = Math.sin(s.face), cos = Math.cos(s.face), out = dx * sin + dz * cos, side = Math.abs(dx * cos - dz * sin);
  return side > STALL.long / 2 + body || out < -body || out > STALL.deep + body ? 0 : STALL.deep + body - out;
}
/** the same way, the other way: how a seller gets back in behind the counter */
export function turned(w: Walk): Walk {
  const n = w.pts.length / 4, pts = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const k = (n - 1 - i) * 4; pts.set([w.pts[k], w.pts[k + 1], w.pts[k + 2], w.length - w.pts[k + 3]], i * 4); }
  return { pts, length: w.length };
}
/**
 * A whole walk, a point a metre, on the ground all the way and a little to the right, so two who meet pass each other;
 * round the stalls, with `detour` round the rings too, and with no corners in it. Null: there is none without a drop, or none that keeps out of a stall and out of a ring.
 */
export function walk(nav: Nav, from: Vec, to: Vec, stalls: readonly Stall[], rings: readonly Ring[], detour = false): Walk | null {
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
      const t = i / n, p = { x: a.x + (b.x - a.x) * t, y: pts[pts.length - 1].y, z: a.z + (b.z - a.z) * t }; // (the last step's height: a landing and a stair in one line are not straight in height)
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
    if (detour) for (const k of rings) {
      const d = Math.abs(y - k.y) < 2 ? Math.hypot(x - k.x, z - k.z) : Infinity, r = k.r + 0.3;
      if (d < r && d > 0.01) { x = k.x + ((x - k.x) * r) / d; z = k.z + ((z - k.z) * r) / d; }
    }
    pts[i] = nav.nearest({ x, y, z }, 0.9) ?? pts[i];
  }
  const out = new Float32Array(pts.length * 4);
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[Math.max(0, i - 1)], l = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
    if (i >= start && (l > 2.4 || Math.abs(p.y - q.y) > 1.4)) return null;
    if (i >= start) for (const k of [0.25, 0.5, 0.75, 1]) if (near.some((n) => within(n, q.x + (p.x - q.x) * k, q.z + (p.z - q.z) * k, 0) > 0 && Math.abs(n.y - p.y) < 2)) return null;
    if (rings.some((k) => Math.abs(k.y - p.y) < 2 && Math.hypot(k.x - p.x, k.z - p.z) < k.r)) return null;
    s += l;
    out.set([p.x, p.y, p.z, s], i * 4);
  }
  return s > 1 ? { pts: out, length: s } : null;
}
