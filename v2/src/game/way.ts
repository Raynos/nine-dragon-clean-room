// The way there, for the marker on the screen: along the city's streets, places and links, never straight through
// the Mass. Centre lines only, so it is small enough for a phone; the marker stands a little way ahead on it.
import { isOpen, isRide } from '../city/graph';
import { centroid, polyDist } from '../city/geom';
import { oldPlan } from '../city/held';
import type { STORY } from '../city/plan';
import type { Vec3 } from '../city/types';
import type { Vec } from '../core/hook';
import { Heap, pathLength, type Nav, type Way } from '../foes/nav';
import type { HandCity } from '../ground/city';
import { handCity } from './where';

/** a point of the way every so many metres */
const EVERY = 5;
/** streets a walker still falls off: gone round while there is another way. Take one out when it is mended.
 *  (The list of v2/tests/world/known-bad.ts: none in the first slice.) */
export const BROKEN: readonly string[] = [
  'temple-street/bell-stair', 'coffin-row/back-7', 'black-lotus/theatre-walk', 'black-lotus/back-4', 'ghost-station/track-bed',
  'pile-forest/ossuary-loop',
];
/** steeper than this is a stair or a climb, not a street that slopes */
const STAIR = 0.2;
/** a drop of more than this is worth saying: the way goes down here (m) */
const JUMP = 1.5;
/** who is further than this from a stair's foot is sent to the foot, and not up the stair (m) */
const FOOT = 3;
/** the marker stands this far ahead at most, and no nearer than this while there is way left (m) */
const AHEAD = 24, LEAST = 5;

interface Dot extends Vec { on: string; from: { k: number; l: number }[] }
const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** The floor along a clear line, felt for a metre at a time: over a landing and then a stair the line is straight on the
 * plan but not in height, and its middle would hang in the air. */
function feel(from: Vec, to: Vec, nav: Nav): Vec[] {
  const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z))), out: Vec[] = [];
  let on = from;
  for (let i = 1; i <= n; i++) out.push((on = nav.nearest({ x: from.x + ((to.x - from.x) * i) / n, y: on.y, z: from.z + ((to.z - from.z) * i) / n }, 1.2) ?? on));
  return out;
}
/** the next thing to walk to on a line of such steps: the foot of the stair on it; on a stair, the end of that stair; or the end of the line */
export function landing(line: readonly Vec[]): number {
  const last = line.length - 1, steep = (i: number): boolean => { const a = line[i], b = line[Math.min(last, i + 2)]; return Math.abs(b.y - a.y) > 0.25 * Math.hypot(b.x - a.x, b.z - a.z) && Math.abs(b.y - a.y) > 0.3; };
  let i = 0;
  while (i < last && !steep(i)) i++;
  if (i >= FOOT || i >= last) return Math.min(i, last);
  while (i < last && (steep(i) || steep(Math.min(last, i + 1)))) i++;
  return i;
}

export class Ways {
  readonly dots: Dot[] = [];
  private goal: Vec | null = null;
  private readonly hand: boolean = false;
  /** on ground built by hand: the corners of the way to a goal, what is left from each, and whether a stair is still to come */
  private trail: { goal: Vec; way: Way[]; left: number[]; stairs: boolean[]; /** the floor from each corner to the one after it, for who draws the way */ lines: Vec[][] | null; /** the corner they were last sent to: it never sends them back to one before it */ on: number } | null = null;
  /** what is left from each dot (metres, a poor street counting for more), the true metres, and the dot after it */
  private left = new Float64Array(0);
  private metres = new Float64Array(0);
  private next = new Int32Array(0);

  constructor(story: keyof typeof STORY = 'netsUp') {
    const first = new Map<string, number[]>(), join = (a: number, b: number, k = 1, way: 'both' | 'up' | 'down' = 'both'): void => {
      const l = dist(this.dots[a], this.dots[b]) * k;
      if (way !== 'down') this.dots[b].from.push({ k: a, l });
      if (way !== 'up') this.dots[a].from.push({ k: b, l });
    };
    const dot = (p: Vec3, on: string): number => this.dots.push({ x: p[0], y: p[1], z: p[2], on, from: [] }) - 1;
    const line = (path: readonly Vec3[], on: string, k: number, way: 'both' | 'up' | 'down' = 'both'): number[] => {
      const out = [dot(path[0], on)];
      for (let i = 0; i + 1 < path.length; i++) {
        const a = path[i], b = path[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / EVERY));
        for (let s = 1; s <= n; s++) { const t = s / n, d = dot([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], on); join(out[out.length - 1], d, k, way); out.push(d); }
      }
      return out;
    };
    const hand = handCity();
    this.hand = !!hand;
    if (hand) { this.byHand(hand, dot, join, line); return; }
    const { PLAN, STORY } = oldPlan();
    for (const d of PLAN.districts) {
      const all: number[] = [];
      for (const s of d.streets) { const l = line(s.path, s.id, BROKEN.includes(s.id) ? 6 : 1); first.set(s.id, l); all.push(...l); }
      // where two streets of a District meet
      for (const a of all) for (const b of all) if (a < b && this.dots[a].on !== this.dots[b].on && Math.hypot(this.dots[a].x - this.dots[b].x, this.dots[a].z - this.dots[b].z) < 4 && Math.abs(this.dots[a].y - this.dots[b].y) < 1.5) join(a, b);
      for (const p of d.places) {
        const c = centroid(p.poly), m = dot([c[0], p.y, c[1]], p.id), own = [m];
        for (const a of all) { const q = this.dots[a]; if (Math.abs(q.y - p.y) < 1.5 && polyDist(p.poly, q.x, q.z) < 1.5) { join(a, m); own.push(a); } }
        first.set(p.id, own);
      }
    }
    for (const r of PLAN.rides) for (const s of r.stations) {
      const m = dot(s.door, s.id), near = (first.get(s.on) ?? []).reduce((a, b) => (dist(this.dots[b], this.dots[m]) < dist(this.dots[a], this.dots[m]) ? b : a), first.get(s.on)?.[0] ?? -1);
      if (near >= 0) join(near, m);
    }
    for (const l of PLAN.links) {
      if (isRide(l) || l.kind === 'updraft' || !isOpen(l, STORY[story])) continue;
      const own = line(l.path, l.id, l.kind === 'hooks' || l.kind === 'ladder' ? 2 : 1, l.way), end = (e: typeof l.a, k: number): void => {
        const list = first.get(e.on);
        if (list?.length) join(list.reduce((a, b) => (dist(this.dots[b], this.dots[k]) < dist(this.dots[a], this.dots[k]) ? b : a)), k);
      };
      end(l.a, own[0]); end(l.b, own[own.length - 1]);
    }
  }

  /** the roads of a hand-built city: joined where they come within 4 m, at their ends within 8 m, and through any court they touch */
  private byHand(city: HandCity, dot: (p: Vec3, on: string) => number, join: (a: number, b: number) => void, line: (path: readonly Vec3[], on: string, k: number) => number[]): void {
    const roads = city.roads.map((r) => line(r.path, r.id, 1)), flat = (a: Dot, b: Dot): number => (Math.abs(a.y - b.y) < 2 ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity);
    roads.forEach((a, i) => roads.slice(i + 1).forEach((b) => {
      for (const p of a) for (const q of b) if (flat(this.dots[p], this.dots[q]) < 4) join(p, q);
      for (const p of [a[0], a[a.length - 1]]) { const q = b.reduce((m, k) => (flat(this.dots[p], this.dots[k]) < flat(this.dots[p], this.dots[m]) ? k : m)); const d = flat(this.dots[p], this.dots[q]); if (d >= 4 && d < 8) join(p, q); }
      for (const p of [b[0], b[b.length - 1]]) { const q = a.reduce((m, k) => (flat(this.dots[p], this.dots[k]) < flat(this.dots[p], this.dots[m]) ? k : m)); const d = flat(this.dots[p], this.dots[q]); if (d >= 4 && d < 8) join(p, q); }
    }));
    for (const c of city.courts) {
      const m = dot([c.poly.reduce((a, v) => a + v[0], 0) / c.poly.length, c.y, c.poly.reduce((a, v) => a + v[1], 0) / c.poly.length], c.id);
      for (const road of roads) for (const k of road) { const q = this.dots[k]; if (Math.abs(q.y - c.y) < 1.5 && polyDist(c.poly, q.x, q.z) < 1.5) join(k, m); }
    }
  }

  /** the dot nearest a goal: above all on its own level */
  private at(p: Vec): number {
    let best = -1, bs = Infinity;
    this.dots.forEach((d, k) => { const s = Math.hypot(d.x - p.x, d.z - p.z) + Math.abs(d.y - p.y) * 4; if (s < bs) { bs = s; best = k; } });
    return best;
  }
  /** the dots a body may join the way at, the best first; one of each street, so a wall between does not spoil them all */
  private around(p: Vec): number[] {
    const best = new Map<string, [number, number]>();
    this.dots.forEach((d, k) => {
      const off = Math.hypot(d.x - p.x, d.z - p.z) + Math.abs(d.y - p.y) * 4, s = off * 1.4 + this.left[k], was = best.get(d.on);
      if (off < 60 && s < Infinity && (!was || s < was[0])) best.set(d.on, [s, k]);
    });
    return [...best.values()].sort((a, b) => a[0] - b[0]).slice(0, 6).map(([, k]) => k);
  }
  /** the way to a new goal, worked out once from its end */
  private plan(goal: Vec): void {
    this.goal = { ...goal };
    this.left = new Float64Array(this.dots.length).fill(Infinity);
    this.metres = new Float64Array(this.dots.length);
    this.next = new Int32Array(this.dots.length).fill(-1);
    const heap = new Heap(), end = this.at(goal);
    this.left[end] = this.metres[end] = dist(this.dots[end], goal);
    heap.push(this.left[end], end);
    while (heap.size) {
      const [g, k] = heap.pop();
      if (g > this.left[k]) continue;
      for (const e of this.dots[k].from) if (g + e.l < this.left[e.k]) { this.left[e.k] = g + e.l; this.metres[e.k] = this.metres[k] + dist(this.dots[k], this.dots[e.k]); this.next[e.k] = k; heap.push(g + e.l, e.k); }
    }
  }
  private static steep(a: Vec, b: Vec): boolean { const up = Math.abs(a.y - b.y); return up > 0.8 && up > STAIR * Math.hypot(a.x - b.x, a.z - b.z); }
  /** from this dot on to the goal: is there a stair to climb, or only streets that slope? */
  private climbs(k: number): boolean {
    for (; this.next[k] >= 0; k = this.next[k]) if (Ways.steep(this.dots[k], this.dots[this.next[k]])) return true;
    return Ways.steep(this.dots[k], this.goal!);
  }
  /** is there a stair between two points in sight of each other, by the floor between them? */
  private stairs(a: Vec, b: Vec, nav: Nav): boolean {
    const n = Math.min(60, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2));
    let was = a.y;
    for (let i = 1; i <= n; i++) {
      const t = i / n, y = nav.nearest({ x: a.x + (b.x - a.x) * t, y: was, z: a.z + (b.z - a.z) * t }, 1.5)?.y ?? was;
      if (Math.abs(y - was) > 0.3 && Math.abs(y - was) > (STAIR * Math.hypot(b.x - a.x, b.z - a.z)) / n) return true;
      was = y;
    }
    return false;
  }
  /**
   * The way over the real floor. It is looked for once for a goal, which is dear, and again only when the player can see
   * no corner of it: so the marker holds still, and never leads up the balcony that happens to be overhead.
   */
  private follow(h: Vec, goal: Vec, nav: Nav): { at: Vec; left: number; stairs: boolean } | null {
    // (a body at a roof's edge or against a wall stands off the walked floor: it looks from the nearest spot that is on it)
    const eye = nav.lineClear(h, h) ? h : nav.nearest(h, 2.5) ?? h;
    for (let again = 0; again < 2; again++) {
      const replanned = again > 0 || !this.trail || dist(this.trail.goal, goal) > 1.5;
      if (replanned) {
        // (through the whole city if it must be: once for a goal, and no foe waits for it)
        const way = nav.path(h, goal, Infinity);
        if (!way) { this.trail = null; return null; }
        const left = way.map(() => 0), stairs = way.map(() => false);
        for (let k = way.length - 2; k >= 0; k--) { left[k] = left[k + 1] + dist(way[k], way[k + 1]); stairs[k] = stairs[k + 1] || (way[k + 1].drop ? way[k].y - way[k + 1].y > JUMP : this.stairs(way[k], way[k + 1], nav)); }
        this.trail = { goal: { ...goal }, way, left, stairs, lines: null, on: 0 };
      }
      const trail = this.trail!, { way, left, stairs, on } = trail;
      for (let k = way.length - 1; k >= on; k--) {
        // (an edge to step off: the foot of it, once they are at the edge)
        const p = way[k], d = dist(h, p), edge = p.drop && k > 0 && Math.hypot(h.x - way[k - 1].x, h.z - way[k - 1].z) < 1;
        if (!edge && !nav.lineClear(eye, p)) continue;
        // (at the corner itself: on to the next, which is in sight from it)
        if (d < 0.8 && k + 1 < way.length) { trail.on = k + 1; return { at: way[k + 1], left: d + left[k], stairs: stairs[k] }; }
        trail.on = k;
        const there = { left: d + left[k], stairs: stairs[k] || (!edge && this.stairs(h, p, nav)) };
        if (edge) return { at: p, ...there };
        const line = feel(eye, p, nav), to = Math.min(landing(line), AHEAD - 1);
        return { at: to < line.length - 1 ? line[to] : k === way.length - 1 ? goal : p, ...there };
      }
      // A new trail already used this position and goal. A second search would return the same hidden corner.
      if (replanned) break;
    }
    // (a way just found holds, though a line to its first corner grazes something: never the streets' way round instead)
    const { way, left, stairs } = this.trail!, d = dist(h, way[0]);
    return { at: way.length > 1 ? way[0] : goal, left: d + left[0], stairs: stairs[0] };
  }
  /** The whole way that `to` follows, on the floor, from `h` to the goal: what the map draws. Null while there is none on foot */
  line(h: Vec, nav: Nav): Vec[] | null {
    const t = this.trail;
    if (!t) return null;
    t.lines ??= t.way.map((p, k) => { const q = t.way[k + 1]; return !q ? [] : q.drop ? [q] : feel(p, q, nav); });
    const p = t.way[t.on], d = dist(h, p);
    return [{ ...h }, ...(p.drop || d < 1 ? [p] : feel(h, p, nav)), ...t.lines.slice(t.on).flat()];
  }
  /** how far it still is from `h` to `goal`, and where to run now: always somewhere the hero can simply walk at. `stairs`: one is on the way */
  to(h: Vec, goal: Vec, nav: Nav): { at: Vec; left: number; stairs: boolean } {
    const far = dist(h, goal);
    const trail = this.hand ? this.follow(h, goal, nav) : null;
    if (trail) return trail;
    if (far < 14 && Math.abs(h.y - goal.y) < 2.5) return { at: this.round(h, goal, nav) ?? goal, left: far, stairs: Ways.steep(h, goal) };
    if (!this.goal || dist(this.goal, goal) > 1.5) this.plan(goal);
    for (const start of this.around(h)) {
      let at: Vec | null = null, k = start, from = start;
      for (; k >= 0; from = k, k = this.next[k]) {
        const d = this.dots[k], off = dist(h, d), floor = nav.nearest(d, 2) ?? d;
        if (off < LEAST) continue;
        // the first one ahead by whatever way there is; then on, as far as the floor goes straight there
        if (!at) at = this.round(h, floor, nav);
        // (over a wide place one step of the way is long, and its middle may lie behind the hero)
        else if ((off <= AHEAD || dist(this.dots[from], d) > EVERY * 1.5) && nav.lineClear(h, floor)) at = { x: d.x, y: d.y, z: d.z };
        else break;
        if (!at) break;
      }
      if (at) return { at, left: this.metres[start] + this.walk(h, this.dots[start], nav), stairs: Ways.steep(h, this.dots[start]) || this.climbs(start) };
      if (k < 0) return { at: goal, left: far, stairs: Ways.steep(h, goal) };
    }
    return { at: goal, left: far, stairs: Ways.steep(h, goal) };
  }
  /** how far it is to a dot: to one on another level by the way there, not through the floor between */
  private walk(h: Vec, d: Vec, nav: Nav): number {
    const way = Math.abs(h.y - d.y) < 2.5 ? null : nav.path(h, nav.nearest(d, 2) ?? d);
    return way ? pathLength(h, way) : dist(h, d);
  }
  /** straight at it, or the first corner on the way round to it; null when there is no way */
  private round(h: Vec, to: Vec, nav: Nav): Vec | null {
    if (nav.lineClear(h, to)) return to;
    const way = nav.path(h, to);
    if (!way) return null;
    // a corner close by is passed over only once the one after it is in the clear: not through the rail it goes round
    let k = 0;
    while (k < way.length && !way[k].drop && Math.hypot(way[k].x - h.x, way[k].z - h.z) < 2 && (Math.hypot(way[k].x - h.x, way[k].z - h.z) < 0.6 || nav.lineClear(h, way[k + 1] ?? to))) k++;
    return way[k] ?? to;
  }
}
