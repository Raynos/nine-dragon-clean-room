// The way over the ground, behind three questions. Foes ask these and nothing else, so the city's own walk
// graph (the generator's) can answer them later. GridNav is the answer for a small place such as the arena:
// it feels the floors out of the colliders once, and walks a half-metre grid on them.
import RAPIER from '@dimforge/rapier3d-compat';
import type { Vec } from '../core/hook';
import { G_PLATFORM, G_WORLD, groups, type Physics } from '../core/physics';
import { M } from '../metrics';
import { endless, real } from '../core/ends';
import { atOnce, Slowly } from '../core/breath';

/** a corner of a path; `drop`: it is reached by stepping off an edge */
export interface Way extends Vec { drop?: boolean }
export interface Nav {
  /** the walkable point nearest `p`, none further than `r` */
  nearest(p: Vec, r?: number): Vec | null;
  /** the corners from `from` to `to`, `to` last; null when no way leads there */
  /** `most`: places looked at before it gives up, where that is counted */
  path(from: Vec, to: Vec, most?: number): Way[] | null;
  /** can a body walk straight from one to the other? */
  lineClear(from: Vec, to: Vec): boolean;
}
export interface Box3 { min: Vec; max: Vec }

/** the length of a path that starts at `from` */
export function pathLength(from: Vec, path: readonly Vec[]): number {
  let l = 0, a = from;
  for (const b of path) { l += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); a = b; }
  return l;
}

/** the nearest first: [how far, whom] */
export class Heap {
  private a: [number, number][] = [];
  get size(): number { return this.a.length; }
  push(f: number, n: number): void {
    const h = this.a, entry: [number, number] = [f, n];
    let c = h.length;
    while (c > 0) {
      const p = (c - 1) >> 1;
      if (h[p][0] <= f) break;
      h[c] = h[p];
      c = p;
    }
    h[c] = entry;
  }
  pop(): [number, number] {
    const h = this.a, top = h[0], last = h.pop()!;
    if (h.length) {
      let p = 0;
      for (;;) {
        let c = 2 * p + 1;
        if (c >= h.length) break;
        if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++;
        if (last[0] <= h[c][0]) break;
        h[p] = h[c];
        p = c;
      }
      h[p] = last;
    }
    return top;
  }
}

const PITCH = 0.5;
/** a floor steeper than this is none (its upright part) */ const FLAT = Math.cos(((M.slopeClimb - 8) * Math.PI) / 180);
const STEP = M.stepHeight + 0.02;
/** the furthest a foe steps down off an edge on its own */
export const MAX_FALL = 5;
/** more than any place felt here needs: things under one another, floors looked at, corners of a way, steps along a line */
const DEEP = 5000, FLOORS = 200_000, NODES = 200_000, STEPS = 20_000;
const NO_TURN = { x: 0, y: 0, z: 0, w: 1 };
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]] as const;

interface Link { to: number; cost: number; drop: boolean }

export class GridNav implements Nav {
  private readonly nx: number;
  private readonly nz: number;
  /** node ids of each column, highest first */
  private readonly cols: number[][] = [];
  readonly pos: Vec[] = [];
  private readonly links: Link[][] = [];
  /** pieces of ground joined by walking, and which pieces each can get to (edges are one way) */
  private readonly piece: number[] = [];
  private readonly gets: Set<number>[] = [];
  // the search's own scratch, kept between searches
  private g = new Float64Array(0);
  private seen = new Uint32Array(0);
  private from = new Int32Array(0);
  private byDrop = new Uint8Array(0);
  private run = 0; /** so often it is felt anew where it lacks a floor (`late`) */ private agains = 2;

  constructor(private phys: Physics, private box: Box3, /** builds() comes piece by piece (making) */ later = false) {
    this.nx = Math.floor((box.max.x - box.min.x) / PITCH) + 1;
    this.nz = Math.floor((box.max.z - box.min.z) / PITCH) + 1;
    if (!later) atOnce(this.builds());
  }
  /** The same in pieces, for a place he is only on his way to: in one go a camp's roof or a boss's floor takes a picture 15 to 30 ms */
  static *making(phys: Physics, box: Box3): Generator<undefined, GridNav> { const its = new GridNav(phys, box, true); yield* its.builds(); return its; }
  private *builds(): Generator<undefined, void> {
    for (let i = 0; i < this.nx * this.nz; i++) { this.cols.push(this.feel(i % this.nx, Math.floor(i / this.nx))); if (i % 8 === 7) yield; }
    yield* this.join(); this.pieces(); yield;
    const n = this.pos.length;
    this.g = new Float64Array(n); this.seen = new Uint32Array(n); this.from = new Int32Array(n); this.byDrop = new Uint8Array(n);
  }

  // ---------------------------------------------------------------- building
  private body = new RAPIER.Capsule(0.32, M.bodyRadius - 0.02);
  /** room to stand: from a step's height up, so the next stair is not a wall */
  private room(x: number, y: number, z: number): boolean {
    return !this.phys.world.intersectionWithShape({ x, y: y + M.stepHeight + 0.62, z }, NO_TURN, this.body, undefined, groups(0xffff, G_WORLD | G_PLATFORM));
  }
  /** floor all round the feet: the very edge of a deck is no place to send anybody */
  private footing(x: number, y: number, z: number): boolean {
    const d = 0.22;
    return [[d, 0], [-d, 0], [0, d], [0, -d]].every(([a, b]) => !!this.phys.cast(x + a, y + M.stepHeight + 0.1, z + b, 0, -1, 0, 2 * M.stepHeight + 0.2));
  }
  private feel(i: number, k: number): number[] {
    const x = this.box.min.x + i * PITCH, z = this.box.min.z + k * PITCH, out: number[] = [];
    let n = 0; for (let y = this.box.max.y; y > this.box.min.y;) {
      if (++n > DEEP) { endless('the floors under one spot', DEEP); break; }
      const h = this.phys.cast(x, y, z, 0, -1, 0, y - this.box.min.y);
      if (!h) break;
      if (h.t > 1e-4) {
        const f = y - h.t;
        if (h.ny >= FLAT && this.room(x, f, z) && this.footing(x, f, z)) { out.push(this.pos.length); this.pos.push({ x, y: f, z }); }
        y = f;
      }
      y -= 0.2; // on down through what was hit
    }
    return out;
  }
  private col(i: number, k: number): readonly number[] { return i < 0 || k < 0 || i >= this.nx || k >= this.nz ? [] : this.cols[k * this.nx + i]; }
  private at(v: number, min: number): number { return Math.round((v - min) / PITCH); }
  private on(i: number, k: number, y: number, step = STEP): number {
    let best = -1, d = step;
    for (const n of this.col(i, k)) { const e = Math.abs(this.pos[n].y - y); if (e <= d) { d = e; best = n; } }
    return best;
  }

  private *join(): Generator<undefined, void> {
    for (let k = 0; k < this.nz; k++) for (let i = 0; i < this.nx; i++) for (const n of this.col(i, k)) {
      if (n % 8 === 7) yield;
      const p = this.pos[n], side = DIRS.map(([dx, dz]) => this.on(i + dx, k + dz, p.y));
      // no cutting corners: a diagonal needs both its sides
      for (let d = 4; d < 8; d++) if (side[d - 4] < 0 || side[(d - 3) % 4] < 0) side[d] = -1;
      const edge = side.some((s) => s < 0) ? 1.6 : 1; // keep a little off walls and edges
      const ls: Link[] = [];
      side.forEach((s, d) => { if (s >= 0) ls.push({ to: s, cost: Math.hypot(d < 4 ? 1 : Math.SQRT2, (this.pos[s].y - p.y) / PITCH) * PITCH * edge, drop: false }); });
      for (let d = 0; d < 4; d++) {
        if (side[d] >= 0) continue;
        const [dx, dz] = DIRS[d];
        // off the edge: clear air beside it, and a floor not too far down
        const far = [2, 3].find((s) => this.room(p.x + dx * s * PITCH, p.y, p.z + dz * s * PITCH));
        if (!far || !this.room(p.x + dx * PITCH, p.y, p.z + dz * PITCH)) continue;
        const below = this.col(i + dx * far, k + dz * far).find((m) => this.pos[m].y < p.y - STEP);
        if (below !== undefined && p.y - this.pos[below].y <= MAX_FALL) ls.push({ to: below, cost: 2 + p.y - this.pos[below].y, drop: true });
      }
      this.links[n] = ls;
    }
  }
  private pieces(): void {
    this.piece.length = this.pos.length;
    this.piece.fill(-1);
    const exits: Set<number>[] = [];
    let count = 0;
    for (let s = 0; s < this.pos.length; s++) {
      if (this.piece[s] >= 0) continue;
      const queue = [s];
      this.piece[s] = count;
      for (const n of queue) for (const l of this.links[n]) if (!l.drop && this.piece[l.to] < 0) { this.piece[l.to] = count; queue.push(l.to); }
      exits.push(new Set());
      count++;
    }
    this.links.forEach((ls, n) => { for (const l of ls) if (this.piece[l.to] !== this.piece[n]) exits[this.piece[n]].add(this.piece[l.to]); });
    for (let c = 0; c < count; c++) {
      const got = new Set([c]);
      for (const p of got) for (const q of exits[p]) got.add(q);
      this.gets.push(got);
    }
  }

  // ---------------------------------------------------------------- asking
  private nearestId(p: Vec, r: number): number {
    if (!real(p, 'a room\'s floors')) return -1; const i0 = this.at(p.x, this.box.min.x), k0 = this.at(p.z, this.box.min.z), w = Math.ceil(r / PITCH);
    let best = -1, bd = Infinity;
    for (let k = k0 - w; k <= k0 + w; k++) for (let i = i0 - w; i <= i0 + w; i++) for (const n of this.col(i, k)) {
      const q = this.pos[n], d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
      if (d <= r && d < bd) { bd = d; best = n; }
    }
    return best;
  }
  /** One can stand there, and the grid has nothing at that spot: it was felt before that floor was there for a query. (Ground that has just been put in is now and then not seen yet, whatever was
   *  refreshed before. In mission 18 Zhen touched down so on floor forty, counted as lost and was gone, and he stood in his duel alone for ever; 24 December 2026) */
  private late(p: Vec): boolean {
    const { min, max } = this.box, i = this.at(p.x, min.x), k = this.at(p.z, min.z); if (this.agains <= 0 || i < 0 || k < 0 || i >= this.nx || k >= this.nz || p.y < min.y || p.y > max.y) return false;
    const x = min.x + i * PITCH, z = min.z + k * PITCH, h = this.phys.cast(x, p.y + 0.6, z, 0, -1, 0, 1.6); if (!h || h.t <= 1e-4 || h.ny < FLAT) return false;
    const y = p.y + 0.6 - h.t; return y > min.y && this.on(i, k, y, 0.1) < 0 && this.room(x, y, z) && this.footing(x, y, z);
  }
  private near(p: Vec, r: number): number {
    const n = this.nearestId(p, r); if (n >= 0 || !real(p, 'a room\'s floors') || !this.late(p)) return n; this.agains--;
    for (const a of [this.cols, this.pos, this.links, this.piece, this.gets]) a.length = 0; this.run = 0; atOnce(this.builds()); return this.nearestId(p, r);
  }
  nearest(p: Vec, r = 2): Vec | null { const n = this.near(p, r); return n < 0 ? null : { ...this.pos[n] }; }

  lineClear(a: Vec, b: Vec): boolean {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (PITCH / 2)));
    if (n > STEPS) { endless('a line over a room\'s floors', STEPS); return false; } let y = a.y;
    for (let s = 0; s <= n; s++) {
      const x = a.x + ((b.x - a.x) * s) / n, z = a.z + ((b.z - a.z) * s) / n;
      const at = this.on(this.at(x, this.box.min.x), this.at(z, this.box.min.z), y, s ? STEP : STEP * 2);
      if (at < 0) return false;
      y = this.pos[at].y;
    }
    return Math.abs(y - b.y) <= STEP * 2;
  }

  path(a: Vec, b: Vec): Way[] | null {
    const s = this.near(a, 2.5), e = this.near(b, 2.5);
    if (s < 0 || e < 0 || !this.gets[this.piece[s]].has(this.piece[e])) return null;
    const run = ++this.run, { g, seen, from, byDrop, pos } = this, goal = pos[e];
    const heap = new Heap();
    const left = (n: number) => Math.hypot(pos[n].x - goal.x, pos[n].y - goal.y, pos[n].z - goal.z);
    g[s] = 0; seen[s] = run; from[s] = -1; byDrop[s] = 0;
    heap.push(left(s), s);
    let turns = 0; while (heap.size) {
      if (++turns > FLOORS) { endless('the way over a room\'s floors', FLOORS); return null; } const [f, n] = heap.pop();
      if (n === e) break;
      if (f > g[n] + left(n) + 1e-9) continue; // an old entry
      for (const l of this.links[n]) {
        const c = g[n] + l.cost;
        if (seen[l.to] === run && c >= g[l.to]) continue;
        seen[l.to] = run; g[l.to] = c; from[l.to] = n; byDrop[l.to] = l.drop ? 1 : 0;
        heap.push(c + left(l.to), l.to);
      }
    }
    if (seen[e] !== run) return null;
    const nodes: number[] = [];
    for (let n = e; n >= 0 && nodes.length <= NODES; n = from[n]) nodes.push(n);
    if (nodes.length > NODES) { endless('the corners of a way over a room\'s floors', NODES); return null; }
    nodes.reverse();
    // pull the string tight, but never across a drop
    const out: Way[] = [];
    for (let i = 0; i < nodes.length - 1;) {
      let j = i + 1;
      if (byDrop[nodes[j]]) { out.push({ ...pos[nodes[i]] }, { ...pos[nodes[j]], drop: true }); i = j; continue; }
      while (j + 1 < nodes.length && !byDrop[nodes[j + 1]] && this.lineClear(pos[nodes[i]], pos[nodes[j + 1]])) j++;
      out.push({ ...pos[nodes[j]] });
      i = j;
    }
    if (!out.length) out.push({ ...goal });
    return out;
  }
}

/** A grid that nobody asks yet: it is felt in the pictures to come, and what is left of it at once as soon as somebody asks */
export class LateNav implements Nav {
  private readonly its: Slowly<GridNav>;
  private broke = false;
  constructor(phys: Physics, box: Box3) { this.its = new Slowly(GridNav.making(phys, box)); /* (he left, and its world with him) */ this.its.soon().catch(() => { this.broke = true; }); }
  /** nothing is left of it to be felt: whoever is put down on it before asks for it as he lands, and gets all the rest in one picture */
  get ready(): boolean { return this.its.is !== undefined || this.broke; }
  nearest(p: Vec, r?: number): Vec | null { return this.its.now().nearest(p, r); }
  path(from: Vec, to: Vec): Way[] | null { return this.its.now().path(from, to); }
  lineClear(from: Vec, to: Vec): boolean { return this.its.now().lineClear(from, to); }
}
