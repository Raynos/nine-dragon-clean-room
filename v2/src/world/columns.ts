/**
 * Where the city is open and what you stand on, as a pure function of place: 2 m columns, 3.5 m storeys, and
 * exact sloped floors for streets, places and Links. Any column can be asked for alone and in any order, so
 * any cell can be built alone. Streets, Wells and view cuts are carved first; what is left is the Mass.
 */
import { distXZ, inPoly, polyDist, triDist, segDist, wellAt } from '../city/geom';
import { SHOP } from '../city/open';
import type { CityPlan, Link, Prism, Vec3 } from '../city/types';
import { CELLS } from '../core/space';
import { M } from '../metrics';
import { isRail, platformLine, TRAIN, trackOf } from './rides';
import { forks } from './forks';
import type { Hand, HandBox } from './hand';
import type { Climbs, Hatch } from './rungs';

/** A column's side. */
export const COL = 2;
export const STOREY = M.storeyHeight;
export const LAYERS = Math.ceil(M.cubeSize / STOREY);
/** columns a side: the 64 m cells' own 512 m, a little more than the cube */
export const SIDE = (CELLS * M.cellSize) / COL;
const ORIGIN = -(SIDE * COL) / 2;
/** the middle of a column */
export const mid = (i: number): number => ORIGIN + (i + 0.5) * COL;
export const colOf = (v: number): number => Math.floor((v - ORIGIN) / COL);
export const inCube = (x: number, z: number): boolean => Math.abs(x) < M.cubeSize / 2 && Math.abs(z) < M.cubeSize / 2;
export const corner = (i: number): number => ORIGIN + i * COL;

/** 'ledge' is the Mass's own top: a shop roof, a Well's ledge. 'slot' is the stepped floor of a view cut. */
export type FloorKind = 'street' | 'place' | 'link' | 'stop' | 'ledge' | 'slot';
export interface Floor {
  readonly y: number;
  readonly kind: FloorKind;
  /** The Street, Place, Link or Station it belongs to; '' for a ledge. */
  readonly id: string;
  /** Solid under it down to its storey's foot; else a deck, DECK m thick. */
  ground: boolean;
  /** Heights of its corners: (x0,z0), (x1,z0), (x1,z1), (x0,z1). */
  readonly corners: readonly [number, number, number, number];
}
export interface Column {
  readonly open: Uint8Array;
  /** Lowest first, ledges and slots too. */
  readonly floors: readonly Floor[];
}
export const DECK = 0.5;
/** Two floors nearer than this in height are one floor, blended. */
const SAME = 2.3;
/** Least height between two floors of one column. */
const HEAD = 3.4;

interface Way { a: Vec3; b: Vec3; half: number; wide: number; open: number; id: string; kind: 'street' | 'link' | 'stop' }
interface Tube { a: Vec3; b: Vec3; r: number; below: number }
interface Pad { poly: Prism['poly']; y: number; clear: number; id: string; well: boolean }
/** A car passes here: no paving in its way. `square`: an upright cage, else a train. */
interface Pass { a: Vec3; b: Vec3; square: boolean }
interface Bucket { passes: Pass[];  ways: Way[]; pads: Pad[]; tubes: Tube[]; bodies: Prism[]; hatches: Hatch[]; carve: HandBox[]; fill: HandBox[] }

/** Sunk ground up to this many tiles is a pit. */
const PIT = 24;

const BUCKET = 16;
const B = (SIDE * COL) / BUCKET;

/** How high in an updraft a glide to its exit starts, with some to spare. */
export const glideOff = (l: Link): number => {
  const a = l.path[l.path.length - 2], b = l.b.at;
  return b[1] + 5 + distXZ(a, b) * (M.glideSink / M.glideSpeed) * 1.3;
};

export class Columns {
  private readonly rough = new Map<number, Column>();
  private readonly memo = new Map<number, Column>();
  private readonly buckets: Bucket[] = Array.from({ length: B * B }, () => ({ passes: [], ways: [], pads: [], tubes: [], bodies: [], hatches: [], carve: [], fill: [] }));
  private readonly wells: { at: (y: number) => readonly (readonly [number, number])[] | null; y0: number; y1: number; box: number[] }[];
  private readonly cuts: { c: CityPlan['viewCuts'][number]; low: number; box: number[] }[];

  constructor(readonly plan: CityPlan, readonly hand: Hand, climbs: Climbs) {
    const way = (path: readonly Vec3[], w: Omit<Way, 'a' | 'b'>): void => path.slice(1).forEach((b, i) => {
      const a = path[i], pad = w.wide + 3;
      this.each(Math.min(a[0], b[0]) - pad, Math.max(a[0], b[0]) + pad, Math.min(a[2], b[2]) - pad, Math.max(a[2], b[2]) + pad, (k) => k.ways.push({ ...w, a, b }));
    });
    const tube = (a: Vec3, b: Vec3, r: number, below = r): void => {
      this.each(Math.min(a[0], b[0]) - r - 1, Math.max(a[0], b[0]) + r + 1, Math.min(a[2], b[2]) - r - 1, Math.max(a[2], b[2]) + r + 1, (k) => k.tubes.push({ a, b, r, below }));
    };
    const over = (poly: Prism['poly'], put: (b: Bucket) => void): void => {
      const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
      this.each(Math.min(...xs) - 3, Math.max(...xs) + 3, Math.min(...zs) - 3, Math.max(...zs) + 3, put);
    };
    const paths = forks(plan);
    for (const d of plan.districts) {
      for (const s of d.streets) way(paths.get(s.id)!, { half: s.width / 2, wide: s.gap / 2, open: s.open, id: s.id, kind: 'street' });
      for (const p of d.places) over(p.poly, (k) => k.pads.push({ poly: p.poly, y: p.y, clear: p.clear, id: p.id, well: p.well !== undefined }));
      for (const b of d.landmark.body) over(b.poly, (k) => k.bodies.push(b));
    }
    for (const l of plan.links) {
      if (isPaved(l)) way(paths.get(l.id)!, { half: l.width / 2, wide: l.width / 2, open: 4.6, id: l.id, kind: 'link' });
      else if (l.kind === 'updraft') {
        // up the shaft, then out along the line an umbrella glides
        const end = l.b.at, top = l.path[l.path.length - 2], leave: Vec3 = [top[0], glideOff(l), top[2]];
        l.path.slice(1, -1).forEach((b, i) => tube(l.path[i], b, M.updraftRadius + 0.8, 0));
        if (leave[1] > top[1]) tube(top, leave, M.updraftRadius + 0.8, 0);
        // (a tall slot: who turns out of the draft late comes out high or low)
        for (const low of [-6, 0, 5]) tube([leave[0], leave[1] - low, leave[2]], [end[0], end[1] + 1.5, end[2]], 4.2, 0);
      }
    }
    for (const [a, b] of climbs.shafts) tube(a, b, 2.8, 0);
    for (const h of climbs.hatches) this.each(h.at[0] - 3, h.at[0] + 3, h.at[2] - 3, h.at[2] + 3, (k) => k.hatches.push(h));
    for (const o of plan.overlooks) tube(o.a, o.b, o.half);
    for (const r of plan.rides) {
      const rail = isRail(r), track = trackOf(r), n = Math.ceil(track.length / 5), over = rail ? TRAIN / 2 : 0;
      for (let k = rail && !r.loop ? -2 : 0; k < n + (rail && !r.loop ? 2 : 0); k++) {
        const at = (m: number): Vec3 => { const p = track.at(m); return [p.x, p.y, p.z]; }, a = at((k * track.length) / n), b = at(((k + 1) * track.length) / n);
        if (k < 0 || k >= n) { if (Math.abs(k < 0 ? k : k - n + 1) * 5 > over + 5) continue; }
        tube(a, b, rail ? 4.3 : 3, 1.5);
        this.each(Math.min(a[0], b[0]) - 4, Math.max(a[0], b[0]) + 4, Math.min(a[2], b[2]) - 4, Math.max(a[2], b[2]) + 4, (q) => q.passes.push({ a, b, square: !rail }));
      }
      for (const s of r.stations) {
        // the platform stops short of the car
        const l = Math.hypot(s.at[0] - s.door[0], s.at[2] - s.door[2]), t = Math.max(0.35, (l - 2.6) / l);
        const end: Vec3 = [s.door[0] + (s.at[0] - s.door[0]) * t, s.at[1], s.door[2] + (s.at[2] - s.door[2]) * t];
        way([s.door, end], { half: 2, wide: 2, open: 5, id: s.id, kind: 'stop' });
        way(platformLine(r, s), { half: 1.6, wide: 1.6, open: 5, id: s.id, kind: 'stop' });
      }
    }
    for (const [list, key] of [[hand.carve, 'carve'], [hand.fill, 'fill']] as const) {
      for (const h of list) this.each(h.from[0], h.to[0], h.from[2], h.to[2], (k) => k[key].push(h));
    }
    for (const f of plan.faces) this.each(f.from[0], f.to[0], f.from[2], f.to[2], (k) => k.carve.push(f));
    this.wells = [...plan.wells, ...plan.skies].map((w) => {
      const pts = w.sections.flatMap((s) => s.poly), byLayer = new Map<number, readonly (readonly [number, number])[] | null>();
      return {
        y0: w.sections[0].y, y1: w.sections[w.sections.length - 1].y, box: bounds(pts, 0),
        at: (y) => { if (!byLayer.has(y)) byLayer.set(y, wellAt(w, y)); return byLayer.get(y)!; },
      };
    });
    this.cuts = plan.viewCuts.map((c) => ({
      c, low: Math.min(c.a[1], c.b[1], c.target[1]) - M.pivotTall,
      box: bounds([c.a, c.b, c.target].map((p) => [p[0], p[2]] as const), c.half + 1),
    }));
  }

  private each(x0: number, x1: number, z0: number, z1: number, put: (b: Bucket) => void): void {
    const k = (v: number): number => Math.max(0, Math.min(B - 1, Math.floor((v - ORIGIN) / BUCKET)));
    for (let i = k(x0); i <= k(x1); i++) for (let j = k(z0); j <= k(z1); j++) put(this.buckets[i * B + j]);
  }
  private bucket(x: number, z: number): Bucket {
    const k = (v: number): number => Math.max(0, Math.min(B - 1, Math.floor((v - ORIGIN) / BUCKET)));
    return this.buckets[k(x) * B + k(z)];
  }

  at(i: number, j: number): Column {
    const key = i * 1024 + j;
    let c = this.memo.get(key);
    if (!c) this.memo.set(key, (c = this.level(i, j)));
    return c;
  }
  has(i: number, j: number): boolean { return this.memo.has(i * 1024 + j); }
  /** before its pits are filled */
  private raw(i: number, j: number): Column {
    const key = i * 1024 + j;
    let c = this.rough.get(key);
    if (!c) this.rough.set(key, (c = this.make(i, j)));
    return c;
  }
  /** A column with its pits filled: sunk roof, a few tiles wide, that nobody could jump out of. */
  private level(i: number, j: number): Column {
    const c = this.raw(i, j);
    let out: { open: Uint8Array; floors: Floor[] } | null = null;
    for (const f of c.floors) {
      if (f.kind !== 'ledge' && f.kind !== 'place') continue;
      const rim = this.rim(i, j, f.y);
      if (rim === null) continue;
      out ??= { open: c.open.slice(), floors: [...c.floors] };
      out.floors.splice(out.floors.indexOf(f), 1);
      const over = out.floors.find((g) => g.y > f.y), top = Math.max(Math.floor(f.y / STOREY + 1e-6) + 1, Math.ceil((rim - 0.45) / STOREY));
      let k = Math.floor(f.y / STOREY + 1e-6);
      while (k < top && k < LAYERS && out.open[k] && !(over && Math.floor(over.y / STOREY) === k)) out.open[k++] = 0;
      if (k < LAYERS && out.open[k] && !(over && over.y - k * STOREY < HEAD + DECK)) { out.floors.push(flat(k * STOREY, 'ledge')); out.floors.sort((a, b) => a.y - b.y); }
      else if (over && k < LAYERS && out.open[k]) { if (Math.floor(over.y / STOREY) > k) for (; k < Math.floor(over.y / STOREY); k++) out.open[k] = 0; over.ground = true; }
    }
    return out ?? c;
  }
  /** The lowest floor over a pit's edge, or null when the ground here is no pit. */
  private rim(i: number, j: number, y: number): number | null {
    const seen = new Set<string>([`${i},${j},${Math.round(y)}`]), todo: [number, number, number][] = [[i, j, y]];
    let rim = Infinity;
    for (const [a, b, h] of todo) for (const [di, dj] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const c = this.raw(a + di, b + dj), own = this.raw(a, b);
      let to: Floor | null = null;
      for (let n = c.floors.length - 1; n >= 0; n--) {
        const f = c.floors[n];
        // too high, or no air over us to rise through: the pit's edge, and solid ground hides what is below it
        // (a hand less than the jump: a tile's edge may stand higher than its middle)
        if (f.y > h + M.designLedgeDoubleJump - 0.2 || (f.y > h + 0.45 && !airOver(own, h, f.y + M.headroomMin))) {
          rim = Math.min(rim, f.y);
          if (f.ground && Math.floor(f.y / STOREY) * STOREY <= h + 0.5) break;
          continue;
        }
        if (c.open[Math.min(LAYERS - 1, Math.floor((Math.max(f.y, h) + 1) / STOREY))]) to = f;
        break;
      }
      if (!to) continue;
      if (to.kind !== 'ledge' && to.kind !== 'place') return null;
      const key = `${a + di},${b + dj},${Math.round(to.y)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (seen.size > PIT) return null;
      todo.push([a + di, b + dj, to.y]);
    }
    return rim < Infinity ? rim : null;
  }
  openAt(i: number, j: number, k: number): boolean {
    return k >= 0 && k < LAYERS && this.at(i, j).open[k] === 1;
  }
  /** Nothing solid at this point (decks and pieces aside). */
  clear(x: number, y: number, z: number): boolean {
    const i = colOf(x), j = colOf(z), k = Math.floor(y / STOREY);
    if (!this.openAt(i, j, k)) return false;
    return !this.at(i, j).floors.some((f) => f.ground && Math.floor(f.y / STOREY) === k && y < f.y);
  }
  /** Does a ride pass within `r` of here? */
  ridden(x: number, y: number, z: number, r: number): boolean {
    return this.bucket(x, z).passes.some((s) => segDist([x, y, z], s.a, s.b) < r);
  }
  /** The spot on the floor under a point, if a hero can stand still there: paving no steeper than they hold, and near the point's height. */
  footing(p: Vec3): Vec3 | null {
    const i = colOf(p[0]), j = colOf(p[2]), f = this.floorUnder(i, j, p[1] + 1.2);
    if (!f || f.y < p[1] - 2 || Math.max(...f.corners) - Math.min(...f.corners) > 1.4) return null;
    const u = (p[0] - corner(i)) / COL, v = (p[2] - corner(j)) / COL, [a, b, c, d] = f.corners;
    return [p[0], (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v, p[2]];
  }
  /** The floor a faller from (x, y, z) meets. */
  floorUnder(i: number, j: number, y: number): Floor | null {
    const fs = this.at(i, j).floors;
    for (let n = fs.length - 1; n >= 0; n--) if (fs[n].y <= y) return fs[n];
    return null;
  }
  /** Let columns go that no loaded cell needs. */
  forget(): void { this.memo.clear(); this.rough.clear(); }

  private make(i: number, j: number): Column {
    const open = new Uint8Array(LAYERS), x = mid(i), z = mid(j);
    // outside there is only air
    if (!inCube(x, z)) return { open: open.fill(1), floors: [] };
    const bk = this.bucket(x, z);
    const slot = new Uint8Array(LAYERS);
    const carve = (y0: number, y1: number): void => {
      for (let k = Math.max(0, Math.floor(y0 / STOREY + 1e-6)); k < LAYERS && k * STOREY < y1 - 1e-6; k++) open[k] = 1;
    };
    // ---- streets and places: their floors, and the air over them
    const cand: { y: number; w: number; id: string; kind: FloorKind; open: number }[] = [];
    for (const s of bk.ways) {
      const [d, y] = beside(s, x, z);
      if (d < s.half + 0.9) { cand.push({ y, w: (1 - d / (s.half + 2.6)) * (s.kind === 'street' ? 1 : 0.8), id: s.id, kind: s.kind, open: s.open }); }
      else if (d < s.wide + 0.9) carve(Math.ceil((y + SHOP) / STOREY) * STOREY, y + s.open);
    }
    for (const p of bk.pads) {
      if (polyDist(p.poly, x, z) > 0.9) continue;
      if (!p.well && this.wells.slice(0, this.plan.wells.length).some((w) => { const s = w.at(p.y); return s && p.y > w.y0 + 1 && inPoly(s, x, z); })) continue;
      cand.push({ y: p.y, w: 0.05, id: p.id, kind: 'place', open: p.clear });
    }
    if (bk.passes.length) for (let n = cand.length - 1; n >= 0; n--) if (bk.passes.some((s) => passes(s, x, cand[n].y, z))) cand.splice(n, 1);
    // ---- Wells, rides, ladders, holes to look through
    for (const w of this.wells) {
      if (x < w.box[0] || x > w.box[1] || z < w.box[2] || z > w.box[3]) continue;
      for (let k = Math.floor(w.y0 / STOREY); k < LAYERS && k * STOREY < w.y1; k++) {
        const s = w.at(Math.min(w.y1, Math.max(w.y0, (k + 0.5) * STOREY)));
        if (s && inPoly(s, x, z)) open[k] = 1;
      }
    }
    for (const t of bk.tubes) {
      const top = Math.max(t.a[1], t.b[1]) + t.r, low = Math.min(t.a[1], t.b[1]) - t.below;
      for (let k = Math.max(0, Math.floor(low / STOREY)); k < LAYERS && k * STOREY < top; k++) {
        const y = (k + 0.5) * STOREY;
        if (segDist([x, Math.max(low, Math.min(top, y)), z], t.a, t.b) < t.r + 0.6) open[k] = 1;
      }
    }
    // ---- view cuts, two storeys at a step, so their floor is a stair for nobody
    for (const { c, low, box } of this.cuts) {
      if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) continue;
      for (let k = 0; k + 1 < LAYERS; k += 2) {
        if (k * STOREY < low - 0.01) continue;
        if (![0, 0.5, 1, 1.5, 2].some((h) => triDist([x, (k + h) * STOREY, z], c.a, c.b, c.target) <= c.half)) continue;
        for (const n of [k, k + 1]) if (!open[n]) { open[n] = 1; slot[n] = 1; }
      }
    }
    // ---- floors: near ones are one floor, blended; too close to stand between, the nearer street wins
    cand.sort((a, b) => a.y - b.y);
    const groups: { y: number; w: number; id: string; kind: FloorKind; last: number; open: number; top: number }[] = [];
    for (const c of cand) {
      const g = groups[groups.length - 1];
      if (g && c.y - g.last < SAME) {
        g.last = c.y; g.top = Math.max(g.top, c.y + c.open);
        if (c.w > g.w) Object.assign(g, { w: c.w, id: c.id, kind: c.kind, y: c.y });
      } else groups.push({ ...c, last: c.y, top: c.y + c.open });
    }
    for (let n = 0; n + 1 < groups.length;) {
      if (groups[n + 1].y - groups[n].y < HEAD) { groups.splice(groups[n].w >= groups[n + 1].w ? n + 1 : n, 1); n = Math.max(0, n - 1); } else n++;
    }
    const floors: Floor[] = [];
    for (const g of groups) {
      // (the Mass's own storeys top out on the grid, so a canyon's roof steps with its street)
      carve(g.y + 0.3, g.top);
      if (bk.hatches.some((h) => Math.abs(h.at[1] - g.y) < 1.6 && Math.hypot(h.at[0] - x, h.at[2] - z) < h.r)) continue;
      const corners = ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([a, b]) => this.height(corner(i + a), corner(j + b), g.y)) as unknown as Floor['corners'];
      const y = (corners[0] + corners[1] + corners[2] + corners[3]) / 4, k = Math.floor(Math.max(0, y) / STOREY);
      open[k] = 1;
      floors.push({ y, kind: g.kind, id: g.id, ground: false, corners });
    }
    const within = (h: HandBox): boolean => x > h.from[0] && x < h.to[0] && z > h.from[2] && z < h.to[2];
    for (const h of bk.carve) if (within(h)) carve(h.from[1], h.to[1]);
    for (const h of bk.fill) if (within(h)) for (let k = Math.ceil(h.from[1] / STOREY); (k + 1) * STOREY <= h.to[1] + 1e-6; k++) open[k] = 0;
    // the open sky
    const sky = this.skyline(x, z);
    for (let k = Math.ceil(sky / STOREY); k < LAYERS; k++) open[k] = 1;
    // ---- landmarks stand in all of it
    const tops: number[] = [];
    for (const b of bk.bodies) {
      if (!inPoly(b.poly, x, z)) continue;
      for (let k = Math.ceil(b.y0 / STOREY); (k + 1) * STOREY <= b.y1; k++) open[k] = 0;
      // no paving under its walls, nor a crawl space
      for (let n = floors.length - 1; n >= 0; n--) if (floors[n].y > b.y0 - 2 && floors[n].y < b.y1 - 0.8) { open[Math.floor(floors[n].y / STOREY)] = 0; floors.splice(n, 1); }
      tops.push(b.y1);
      // nor a slit between it and what it stands on
      const k = Math.floor(b.y0 / STOREY);
      if (k * STOREY < b.y0 && b.y0 - k * STOREY < M.headroomMin) open[k] = 0;
    }

    for (let n = floors.length - 1; n >= 0; n--) if (!open[Math.floor(Math.max(0, floors[n].y) / STOREY)]) floors.splice(n, 1);
    // (nor is a roof one, where the next body stands on it)
    const roofed = (y: number): boolean => bk.bodies.some((b) => b.y0 < y + M.headroomMin && b.y1 > y + 0.1 && inPoly(b.poly, x, z));
    for (const y of tops) if (!roofed(y) && open[Math.min(LAYERS - 1, Math.floor(y / STOREY))] && open[Math.min(LAYERS - 1, Math.floor((y + M.headroomMin) / STOREY))] && !floors.some((f) => Math.abs(f.y - y) < HEAD)) floors.push(flat(y, 'ledge'));
    for (let k = 0; k < LAYERS; k++) {
      if (!open[k] || (k > 0 && open[k - 1])) continue;
      const own = floors.filter((f) => Math.floor(f.y / STOREY) === k).sort((a, b) => a.y - b.y)[0];
      if (own) own.ground = true;
      else if (!floors.some((f) => f.y >= k * STOREY && f.y - DECK < k * STOREY + 0.6)) floors.push(flat(k * STOREY, slot[k] ? 'slot' : 'ledge'));
    }
    floors.sort((a, b) => a.y - b.y);
    return { open, floors };
  }

  /** The paving's height at a point, near `y`: every way and place there, weighed by how far inside it we are. */
  private height(x: number, z: number, y: number): number {
    const bk = this.bucket(x, z);
    let sum = 0, all = 0, near = y, best = Infinity;
    const add = (h: number, w: number, d: number): void => {
      if (Math.abs(h - y) > SAME) return;
      sum += h * w; all += w;
      if (d < best) { best = d; near = h; }
    };
    // (each way counts once, by its nearest piece)
    for (let n = 0; n < bk.ways.length;) {
      const s = bk.ways[n];
      let d = Infinity, h = 0;
      for (; n < bk.ways.length && bk.ways[n].id === s.id; n++) { const [e, g] = beside(bk.ways[n], x, z); if (e < d && Math.abs(g - y) <= SAME) { d = e; h = g; } }
      if (d < s.half + 2.6) add(h, (1 - d / (s.half + 2.6)) ** 2 * (s.kind === 'street' ? 1 : 0.5), d);
    }
    for (const p of bk.pads) if (Math.abs(p.y - y) <= SAME) { const d = polyDist(p.poly, x, z); if (d < 2.4) add(p.y, 0.04 * (1 - d / 2.4), d); }
    return all > 1e-9 ? sum / all : near;
  }

  private skyline(x: number, z: number): number {
    const n = (v: number): number => Math.max(0, Math.min(9, Math.floor((v + 250) / 50)));
    return this.plan.skyline[n(z)][n(x)];
  }
}

/** Air in a column from the floor at `y` up to `top`? */
const airOver = (c: Column, y: number, top: number): boolean => {
  for (let k = Math.floor(y / STOREY + 1e-6); k <= Math.floor(top / STOREY); k++) if (!c.open[k]) return false;
  return !c.floors.some((f) => f.y > y + 0.1 && f.y - DECK < top);
};
const flat = (y: number, kind: FloorKind): Floor => ({ y, kind, id: '', ground: true, corners: [y, y, y, y] });

/** Links you walk. */
export const isPaved = (l: Link): boolean => l.kind === 'stairs' || l.kind === 'ramp' || l.kind === 'bridge';

/** Plan distance from a way's line, and its height there. */
function beside(s: Way, x: number, z: number): [number, number] {
  const dx = s.b[0] - s.a[0], dz = s.b[2] - s.a[2], l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (z - s.a[2]) * dz) / l2)) : 0;
  return [Math.hypot(x - s.a[0] - dx * t, z - s.a[2] - dz * t), s.a[1] + (s.b[1] - s.a[1]) * t];
}
/** Would a tile here, at height y, stand in the way of a car? */
function passes(s: Pass, x: number, y: number, z: number): boolean {
  const lo = Math.min(s.a[1], s.b[1]), hi = Math.max(s.a[1], s.b[1]);
  if (y < lo - 1 || y > hi + 2.4) return false;
  if (!s.square) return beside({ a: s.a, b: s.b } as Way, x, z)[0] < TRAM_HALF + 1.5;
  const t = hi > lo ? Math.max(0, Math.min(1, (y - s.a[1]) / (s.b[1] - s.a[1]))) : 0;
  return Math.abs(x - s.a[0] - (s.b[0] - s.a[0]) * t) < CAGE_HALF + 1.05 && Math.abs(z - s.a[2] - (s.b[2] - s.a[2]) * t) < CAGE_HALF + 1.05;
}
const TRAM_HALF = 1.5, CAGE_HALF = 1.5;
const bounds = (pts: readonly (readonly [number, number])[], pad: number): number[] =>
  [Math.min(...pts.map((p) => p[0])) - pad, Math.max(...pts.map((p) => p[0])) + pad, Math.min(...pts.map((p) => p[1])) - pad, Math.max(...pts.map((p) => p[1])) + pad];
