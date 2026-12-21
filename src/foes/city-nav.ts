// The foes' way about one District, over the city's own ground: a node for every 2 m tile of paving, worked out
// the first time somebody asks about it. The rules are world/graph.ts's, less what a foe cannot do: it walks,
// takes stairs, and steps off an edge; it never jumps, hooks or rides. Ground of another District is no ground.
import { inPoly } from '../city/geom';
import type { DistrictId } from '../city/types';
import type { Vec } from '../core/hook';
import { colOf, corner, DECK, LAYERS, mid, SIDE, STOREY, type Column, type Columns, type Floor } from '../world/columns';
import { M } from '../metrics';
import { Heap, MAX_FALL, type Nav, type Way } from './nav';

const STEP = M.stepHeight - 0.05;
const ROOM = 1.8;
/** a body's middle keeps this far in from an edge or a wall */
const KEEP = 0.5;
/** a search gives up past this many tiles, or this far from where it began (m): no chase is that long */
const TILES = 2600, RANGE = 70;
/** tiles side by side, as graph.ts pairs them: the way, our two corners there, theirs */
const SIDES = [[1, 0, 1, 2, 0, 3], [0, 1, 2, 3, 1, 0], [-1, 0, 3, 0, 2, 1], [0, -1, 0, 1, 3, 2]] as const;
/** floors a column may hold, as far as a node's number goes */
const DEEP = 64;

interface Edge { to: number; drop: boolean; cost: number }

export class CityNav implements Nav {
  private readonly edges = new Map<number, readonly Edge[]>();
  /** searches that found no way: everywhere they got to from there. The ground does not change. */
  private readonly dead: { goal: number; seen: Set<number> }[] = [];

  /** `mine`: is this floor the District's? */
  constructor(private readonly cols: Columns, private readonly mine: (f: Floor, x: number, z: number) => boolean) {}

  /** all of the city, for the hero: where a path leads, not where they may go */
  static all(cols: Columns): CityNav { return new CityNav(cols, () => true); }
  /** A District's streets and places, the Links that join them, and the roofs inside its volumes. */
  static of(cols: Columns, district: DistrictId): CityNav {
    const links = new Set(cols.plan.links.filter((l) => l.a.district === district && l.b.district === district).map((l) => l.id));
    const stops = new Set(cols.plan.rides.flatMap((r) => r.stations).filter((s) => s.district === district).map((s) => s.id));
    const d = cols.plan.districts.find((k) => k.id === district)!;
    const inside = (x: number, y: number, z: number): boolean => d.volumes.some((v) => y >= v.y0 && y <= v.y1 && inPoly(v.poly, x, z));
    return new CityNav(cols, (f, x, z) => (f.id ? f.id.startsWith(`${district}/`) || links.has(f.id) || stops.has(f.id) : f.kind === 'ledge' && inside(x, f.y, z)));
  }

  // ---------------------------------------------------------------- the ground
  private col(i: number, j: number): Column | null { return i < 0 || j < 0 || i >= SIDE || j >= SIDE ? null : this.cols.at(i, j); }
  private node(i: number, j: number, n: number): number { return (i * SIDE + j) * DEEP + n; }
  private tile(k: number): [number, number, Floor] { const c = Math.floor(k / DEEP), i = Math.floor(c / SIDE), j = c % SIDE; return [i, j, this.cols.at(i, j).floors[k % DEEP]]; }
  private mid(k: number): Vec { const [i, j, f] = this.tile(k); return { x: mid(i), y: f.y, z: mid(j) }; }
  /** the paving's height at a point of its tile */
  private height(f: Floor, i: number, j: number, x: number, z: number): number {
    const u = (x - corner(i)) / 2, v = (z - corner(j)) / 2, [a, b, c, d] = f.corners;
    return (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v;
  }
  private room(c: Column, lo: number, hi: number, own: Floor): boolean {
    for (let k = Math.floor(lo / STOREY); k <= Math.floor(hi / STOREY); k++) if (k < 0 || k >= LAYERS || !c.open[k]) return false;
    return !c.floors.some((g) => g !== own && g.y - (g.ground ? g.y % STOREY : DECK) < hi && g.y > lo);
  }
  private stands(i: number, j: number, f: Floor): boolean {
    const [a, b, c, d] = f.corners;
    return Math.max(a, b, c, d) - Math.min(a, b, c, d) < 2.2 && this.mine(f, mid(i), mid(j)) && this.room(this.cols.at(i, j), f.y + 0.1, f.y + ROOM, f);
  }

  private from(k: number): readonly Edge[] {
    let out = this.edges.get(k);
    if (out) return out;
    const list: Edge[] = [], [i, j, f] = this.tile(k);
    for (const [di, dj, p, q, cp, cq] of SIDES) {
      const c = this.col(i + di, j + dj);
      if (!c) continue;
      const e1 = (f.corners[p] + f.corners[q]) / 2;
      for (let m = c.floors.length - 1; m >= 0; m--) {
        const g = c.floors[m], up = (g.corners[cp] + g.corners[cq]) / 2 - e1;
        if (up > STEP) continue;
        // the first floor under our own level: step onto it, or fall to it; what is below it is out of reach
        const top = Math.max(e1, e1 + up);
        if (-up <= MAX_FALL && this.stands(i + di, j + dj, g) && this.room(c, Math.max(top, g.y) + 0.1, top + ROOM, g) && this.room(this.cols.at(i, j), Math.max(top, f.y) + 0.1, top + ROOM, f)) {
          list.push({ to: this.node(i + di, j + dj, m), drop: -up > STEP, cost: -up > STEP ? 4 - up : Math.hypot(2, g.y - f.y) });
        }
        break;
      }
    }
    // a little off walls and edges
    if (list.filter((e) => !e.drop).length < 4) for (const e of list) e.cost *= 1.25;
    this.edges.set(k, (out = list));
    return out;
  }
  private walks(k: number, d: number): boolean {
    const [di, dj] = SIDES[d], [i, j] = this.tile(k), c = (i + di) * SIDE + j + dj;
    return this.from(k).some((e) => !e.drop && Math.floor(e.to / DEEP) === c);
  }
  private across(k: number, u: number, v: number): boolean {
    const [di, dj] = SIDES[u], [i, j] = this.tile(k), c = (i + di) * SIDE + j + dj, e = this.from(k).find((l) => !l.drop && Math.floor(l.to / DEEP) === c);
    return !!e && this.walks(e.to, v);
  }

  // ---------------------------------------------------------------- asking
  private find(p: Vec, r: number): { k: number; at: Vec } | null {
    let best: { k: number; at: Vec } | null = null, bd = r + 1e-6;
    for (let i = colOf(p.x - r); i <= colOf(p.x + r); i++) for (let j = colOf(p.z - r); j <= colOf(p.z + r); j++) {
      const c = this.col(i, j);
      if (!c) continue;
      c.floors.forEach((f, n) => {
        if (Math.abs(f.y - p.y) > r + 1.2 || !this.stands(i, j, f)) return;
        const k = this.node(i, j, n), x0 = corner(i), z0 = corner(j);
        let x = Math.min(x0 + 2, Math.max(x0, p.x)), z = Math.min(z0 + 2, Math.max(z0, p.z));
        if (x > x0 + 2 - KEEP && !this.walks(k, 0)) x = x0 + 2 - KEEP;
        if (z > z0 + 2 - KEEP && !this.walks(k, 1)) z = z0 + 2 - KEEP;
        if (x < x0 + KEEP && !this.walks(k, 2)) x = x0 + KEEP;
        if (z < z0 + KEEP && !this.walks(k, 3)) z = z0 + KEEP;
        // and off the corner of a wall that only the tile across from it touches
        const u = x < x0 + KEEP ? 2 : x > x0 + 2 - KEEP ? 0 : -1, v = z < z0 + KEEP ? 3 : z > z0 + 2 - KEEP ? 1 : -1;
        if (u >= 0 && v >= 0 && !this.across(k, u, v)) x = u ? x0 + KEEP : x0 + 2 - KEEP;
        const y = this.height(f, i, j, x, z), d = Math.hypot(x - p.x, y - p.y, z - p.z);
        if (d < bd) { bd = d; best = { k, at: { x, y, z } }; }
      });
    }
    return best;
  }
  nearest(p: Vec, r = 2): Vec | null { return this.find(p, r)?.at ?? null; }

  /** the floor of a point as near as a step to `y`, or NaN */
  private on(x: number, y: number, z: number, step: number): number {
    const i = colOf(x), j = colOf(z), c = this.col(i, j);
    if (!c) return NaN;
    let best = NaN, d = step;
    for (const f of c.floors) {
      if (Math.abs(f.y - y) > 2.5) continue;
      const h = this.height(f, i, j, x, z), e = Math.abs(h - y);
      if (e <= d && this.stands(i, j, f)) { d = e; best = h; }
    }
    return best;
  }
  lineClear(a: Vec, b: Vec): boolean {
    const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / 0.4));
    // a body's width of it: the middle and both shoulders, but at the two ends only the middle (they may hug a wall)
    const sx = l ? (-(b.z - a.z) / l) * 0.4 : 0, sz = l ? ((b.x - a.x) / l) * 0.4 : 0;
    let y = a.y;
    for (let s = 0; s <= n; s++) {
      const x = a.x + ((b.x - a.x) * s) / n, z = a.z + ((b.z - a.z) * s) / n, h = this.on(x, y, z, s ? STEP : 1.2);
      if (Number.isNaN(h)) return false;
      y = h;
      if (s * 0.4 > 0.6 && (n - s) * 0.4 > 0.6 && (Number.isNaN(this.on(x + sx, y, z + sz, STEP)) || Number.isNaN(this.on(x - sx, y, z - sz, STEP)))) return false;
    }
    return Math.abs(y - b.y) <= 1.2;
  }

  path(a: Vec, b: Vec): Way[] | null {
    const s = this.find(a, 2.5), e = this.find(b, 2.5);
    if (!s || !e) return null;
    if (s.k === e.k) return [{ ...e.at }];
    if (this.dead.some((d) => d.goal === e.k && d.seen.has(s.k))) return null;
    const goal = e.at, left = (p: Vec): number => Math.hypot(p.x - goal.x, p.y - goal.y, p.z - goal.z);
    const best = new Map<number, { g: number; by: number; drop: boolean }>([[s.k, { g: 0, by: -1, drop: false }]]), done = new Set<number>(), heap = new Heap();
    heap.push(left(s.at), s.k);
    while (heap.size && done.size < TILES) {
      const [, k] = heap.pop();
      if (k === e.k) break;
      if (done.has(k)) continue;
      done.add(k);
      const { g } = best.get(k)!;
      for (const l of this.from(k)) {
        const c = g + l.cost, old = best.get(l.to);
        if (old && old.g <= c) continue;
        const p = this.mid(l.to);
        if (Math.hypot(p.x - s.at.x, p.y - s.at.y, p.z - s.at.z) > RANGE) continue;
        best.set(l.to, { g: c, by: k, drop: l.drop });
        heap.push(c + left(p), l.to);
      }
    }
    if (!best.has(e.k)) {
      if (this.dead.push({ goal: e.k, seen: done }) > 6) this.dead.shift();
      return null;
    }
    const ways: Way[] = [];
    for (let k = e.k; k !== s.k;) { const n = best.get(k)!; ways.unshift({ ...(k === e.k ? goal : this.mid(k)), drop: n.drop || undefined }); k = n.by; }
    // pull the string tight, but never across a drop
    const out: Way[] = [];
    let at: Vec = s.at;
    for (let i = 0; i < ways.length;) {
      if (ways[i].drop) { out.push(ways[i]); at = ways[i++]; continue; }
      let j = i;
      while (j + 1 < ways.length && !ways[j + 1].drop && this.lineClear(at, ways[j + 1])) j++;
      out.push(ways[j]);
      at = ways[j];
      i = j + 1;
    }
    return out;
  }
}
