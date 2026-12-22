// The way over hand-built ground. The floors are felt out of the real colliders once, when the site is built
// (tools/ground.ts), and shipped as a small file; on the page this only answers. Half a metre a step, everything in
// typed arrays, so ground of a few hundred metres costs a phone a few megabytes and no working out.
import type { Vec } from '../core/hook';
import { MAX_FALL, type Nav, type Way } from '../foes/nav';
import { M } from '../metrics';

export const PITCH = 0.5;
export const STEP = M.stepHeight + 0.02;
/** four sides, then the four corners between them */
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]] as const;

/** `first`: where each column's floors begin in `y`, highest first. `drops`: pairs, from a floor's edge to the floor below. */
export interface FlatData { min: Vec; nx: number; nz: number; first: Uint32Array; y: Float32Array; drops: Uint32Array }

const MAGIC = 0x4e44474e; // "NDGN"
const DIAGONAL = PITCH * Math.SQRT2;

/** The floor grid queues many thousands of candidates. Reuse the storage
 * between searches and retain the order of equal priorities. */
export class FloorHeap {
  private costs = new Float64Array(256);
  private nodes = new Uint32Array(256);
  size = 0;
  poppedCost = 0;

  push(cost: number, node: number): void {
    if (this.size === this.costs.length) {
      const costs = new Float64Array(this.size * 2), nodes = new Uint32Array(this.size * 2);
      costs.set(this.costs); nodes.set(this.nodes);
      this.costs = costs; this.nodes = nodes;
    }
    const { costs, nodes } = this;
    let at = this.size++;
    while (at > 0) {
      const parent = (at - 1) >> 1;
      if (costs[parent] <= cost) break;
      costs[at] = costs[parent]; nodes[at] = nodes[parent];
      at = parent;
    }
    costs[at] = cost; nodes[at] = node;
  }

  pop(): number {
    const { costs, nodes } = this;
    const top = nodes[0], size = --this.size;
    this.poppedCost = costs[0];
    if (size === 0) return top;
    const cost = costs[size], node = nodes[size];
    let at = 0;
    for (;;) {
      let child = 2 * at + 1;
      if (child >= size) break;
      if (child + 1 < size && costs[child + 1] < costs[child]) child++;
      if (cost <= costs[child]) break;
      costs[at] = costs[child]; nodes[at] = nodes[child];
      at = child;
    }
    costs[at] = cost; nodes[at] = node;
    return top;
  }
}
/** heights are kept in centimetres over `min.y`; a column says only how many floors it has */
export function pack(d: FlatData): ArrayBuffer {
  const n = d.y.length, cols = d.nx * d.nz, head = 32, pad = (v: number): number => (v + 3) & ~3;
  const out = new ArrayBuffer(head + pad(cols) + pad(n * 2) + d.drops.length * 4), v = new DataView(out);
  [MAGIC, d.nx, d.nz, n, d.drops.length].forEach((x, i) => v.setUint32(i * 4, x, true));
  [d.min.x, d.min.y, d.min.z].forEach((x, i) => v.setFloat32(20 + i * 4, x, true));
  const count = new Uint8Array(out, head, cols), y = new Uint16Array(out, head + pad(cols), n);
  for (let c = 0; c < cols; c++) { const k = d.first[c + 1] - d.first[c]; if (k > 255) throw new Error('more than 255 floors in a column'); count[c] = k; }
  for (let i = 0; i < n; i++) y[i] = Math.round((d.y[i] - d.min.y) * 100);
  new Uint32Array(out, head + pad(cols) + pad(n * 2), d.drops.length).set(d.drops);
  return out;
}
export function unpack(b: ArrayBuffer): FlatData {
  const v = new DataView(b), [magic, nx, nz, n, nd] = [0, 1, 2, 3, 4].map((i) => v.getUint32(i * 4, true)), cols = nx * nz, head = 32, pad = (x: number): number => (x + 3) & ~3;
  if (magic !== MAGIC) throw new Error('not a ground file');
  const min = { x: v.getFloat32(20, true), y: v.getFloat32(24, true), z: v.getFloat32(28, true) };
  const count = new Uint8Array(b, head, cols), cm = new Uint16Array(b, head + pad(cols), n), first = new Uint32Array(cols + 1), y = new Float32Array(n);
  for (let c = 0; c < cols; c++) first[c + 1] = first[c] + count[c];
  for (let i = 0; i < n; i++) y[i] = min.y + cm[i] / 100;
  return { min, nx, nz, first, y, drops: new Uint32Array(b, head + pad(cols) + pad(n * 2), nd).slice() };
}

export class FlatNav implements Nav {
  /** which column each floor is in */
  private readonly col: Uint32Array;
  /** the floor next to each floor on its eight sides, or -1 */
  private readonly side: Int32Array;
  /** The wall and edge penalty belongs to the floor, independent of the search. */
  private readonly edge: Uint8Array;
  /** where each floor's drops begin in `to` */
  private readonly dropAt: Uint32Array;
  private readonly dropTo: Uint32Array;
  /** pieces of ground joined by walking, and what pieces each can get to by stepping off edges too */
  private readonly piece: Int32Array;
  private readonly gets: Set<number>[] = [];
  // the search's own scratch, kept between searches
  private readonly g: Float32Array;
  /** Distance to the goal for nodes seen in this search. Keep the full precision of Math.hypot for heap order. */
  private readonly heuristic: Float64Array;
  private readonly seen: Uint32Array;
  private readonly from: Int32Array;
  private readonly byDrop: Uint8Array;
  private readonly heap = new FloorHeap();
  /** Most guidance searches depart from a new floor for the same destination. */
  private guideGoal = -1;
  private guideBounds: Float64Array | null = null;
  private guideCosts: Float64Array | null = null;
  /** Optimal suffixes. Zero means unknown, and the sign of node + 1 marks a drop. */
  private guideNext: Int32Array | null = null;
  private readonly guideExpanded: number[] = [];
  private run = 0;

  constructor(readonly d: FlatData) {
    const n = d.y.length;
    this.col = new Uint32Array(n);
    for (let c = 0; c < d.nx * d.nz; c++) for (let i = d.first[c]; i < d.first[c + 1]; i++) this.col[i] = c;
    this.side = sides(d, this.col);
    this.edge = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      for (let k = i * 8; k < (i + 1) * 8; k++) if (this.side[k] < 0) { this.edge[i] = 1; break; }
    }
    this.dropAt = new Uint32Array(n + 1); this.dropTo = new Uint32Array(d.drops.length / 2);
    for (let i = 0; i < d.drops.length; i += 2) this.dropAt[d.drops[i] + 1]++;
    for (let i = 0; i < n; i++) this.dropAt[i + 1] += this.dropAt[i];
    const at = this.dropAt.slice();
    for (let i = 0; i < d.drops.length; i += 2) this.dropTo[at[d.drops[i]]++] = d.drops[i + 1];
    this.piece = new Int32Array(n).fill(-1);
    this.pieces();
    this.g = new Float32Array(n); this.heuristic = new Float64Array(n); this.seen = new Uint32Array(n);
    this.from = new Int32Array(n); this.byDrop = new Uint8Array(n);
  }
  get size(): number { return this.d.y.length; }

  private pieces(): void {
    const n = this.size, queue = new Int32Array(n), exits: Set<number>[] = [];
    for (let s = 0; s < n; s++) {
      if (this.piece[s] >= 0) continue;
      const id = exits.length;
      exits.push(new Set());
      this.piece[s] = id; queue[0] = s;
      for (let a = 0, b = 1; a < b; a++) for (let k = 0; k < 8; k++) { const t = this.side[queue[a] * 8 + k]; if (t >= 0 && this.piece[t] < 0) { this.piece[t] = id; queue[b++] = t; } }
    }
    for (let i = 0; i < n; i++) for (let k = this.dropAt[i]; k < this.dropAt[i + 1]; k++) if (this.piece[this.dropTo[k]] !== this.piece[i]) exits[this.piece[i]].add(this.piece[this.dropTo[k]]);
    for (let c = 0; c < exits.length; c++) { const got = new Set([c]); for (const p of got) for (const q of exits[p]) got.add(q); this.gets.push(got); }
  }

  x(n: number): number { return this.d.min.x + (this.col[n] % this.d.nx) * PITCH; }
  z(n: number): number { return this.d.min.z + Math.floor(this.col[n] / this.d.nx) * PITCH; }
  private vec(n: number): Vec { return { x: this.x(n), y: this.d.y[n], z: this.z(n) }; }
  private on(x: number, y: number, z: number, step: number): number { return floorAt(this.d, Math.round((x - this.d.min.x) / PITCH), Math.round((z - this.d.min.z) / PITCH), y, step); }

  private nearestId(p: Vec, r: number): number {
    const { d } = this, i0 = Math.round((p.x - d.min.x) / PITCH), k0 = Math.round((p.z - d.min.z) / PITCH), w = Math.ceil(r / PITCH);
    let best = -1, bd = r * r + 1e-6;
    for (let k = Math.max(0, k0 - w); k <= Math.min(d.nz - 1, k0 + w); k++) for (let i = Math.max(0, i0 - w); i <= Math.min(d.nx - 1, i0 + w); i++) {
      const c = k * d.nx + i, dx = d.min.x + i * PITCH - p.x, dz = d.min.z + k * PITCH - p.z;
      for (let n = d.first[c]; n < d.first[c + 1]; n++) { const s = dx * dx + dz * dz + (d.y[n] - p.y) ** 2; if (s < bd) { bd = s; best = n; } }
    }
    return best;
  }
  nearest(p: Vec, r = 2): Vec | null { const n = this.nearestId(p, r); return n < 0 ? null : this.vec(n); }
  /** can a body get from one to the other at all, walking and stepping off edges? */
  joined(a: Vec, b: Vec): boolean { const s = this.nearestId(a, 2.5), e = this.nearestId(b, 2.5); return s >= 0 && e >= 0 && this.gets[this.piece[s]].has(this.piece[e]); }

  lineClear(a: Vec, b: Vec): boolean {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (PITCH / 2)));
    let y = a.y;
    for (let s = 0; s <= n; s++) {
      const at = this.on(a.x + ((b.x - a.x) * s) / n, y, a.z + ((b.z - a.z) * s) / n, s ? STEP : STEP * 2);
      if (at < 0) return false;
      y = this.d.y[at];
    }
    return Math.abs(y - b.y) <= STEP * 2;
  }

  /** `most`: floors looked at before it gives up, so a foe's wish can never hold a frame */
  path(a: Vec, b: Vec, most = 60_000): Way[] | null {
    const s = this.nearestId(a, 2.5), e = this.nearestId(b, 2.5);
    if (s < 0 || e < 0 || !this.gets[this.piece[s]].has(this.piece[e])) return null;
    const run = ++this.run, { seen, from, byDrop, d, side, edge, heap } = this, gx = this.x(e), gy = d.y[e], gz = this.z(e);
    // A foe's local query must leave the guide's current goal in the cache.
    const guidance = most === Infinity;
    const heuristic = guidance ? (this.guideBounds ??= new Float64Array(this.size)) : this.heuristic;
    // Learn from full-precision costs. Bounded queries keep their prior rounding and tolerances.
    const g = guidance ? (this.guideCosts ??= new Float64Array(this.size)) : this.g;
    const next = guidance ? (this.guideNext ??= new Int32Array(this.size)) : null;
    const improved = guidance ? 0 : 1e-4, stale = guidance ? 0 : 1e-3;
    const expanded = this.guideExpanded;
    if (next && this.guideGoal !== e) {
      this.guideGoal = e;
      heuristic.fill(-1);
      next.fill(0);
    }
    const left = (n: number): number => Math.hypot(this.x(n) - gx, d.y[n] - gy, this.z(n) - gz);
    const reach = (t: number, n: number, c: number, drop: number): void => {
      if (seen[t] === run) {
        if (c >= g[t] - improved) return;
      } else {
        seen[t] = run;
        if (!guidance || heuristic[t] < 0) heuristic[t] = left(t);
      }
      g[t] = c; from[t] = n; byDrop[t] = drop;
      heap.push(c + heuristic[t], t);
    };
    g[s] = 0; seen[s] = run; from[s] = -1; byDrop[s] = 0;
    if (!guidance || heuristic[s] < 0) heuristic[s] = left(s);
    heap.size = 0;
    heap.push(heuristic[s], s);
    let looked = 0, end = -1;
    while (heap.size) {
      const n = heap.pop();
      if (n === e) { end = n; break; }
      if (heap.poppedCost > g[n] + heuristic[n] + stale) continue; // an old entry
      // A cached suffix has an exact remaining cost. When it reaches the head of the
      // queue, nothing left to explore can improve the complete route through it.
      if (next?.[n]) { end = n; break; }
      if (++looked > most) return null;
      if (next) expanded[looked - 1] = n;
      const row = n * 8, y = d.y[n], cost = g[n], penalty = edge[n] ? 1.6 : 1;
      for (let k = 0; k < 8; k++) {
        const t = side[row + k];
        if (t < 0) continue;
        const across = k < 4 ? PITCH : DIAGONAL, rise = d.y[t] - y;
        reach(t, n, cost + (rise === 0 ? across : Math.hypot(across, rise)) * penalty, 0);
      }
      for (let k = this.dropAt[n]; k < this.dropAt[n + 1]; k++) reach(this.dropTo[k], n, cost + 2 + y - d.y[this.dropTo[k]], 1);
    }
    if (end < 0) return null;
    const nodes: number[] = [];
    for (let n = end; n >= 0; n = from[n]) nodes.push(n);
    nodes.reverse();
    if (next) {
      const total = g[end] + heuristic[end];
      // Adaptive A*: subtract the optimal cost to each expanded floor from the
      // optimal cost to the goal to tighten its lower bound for the next search.
      for (let i = 0; i < looked; i++) {
        const n = expanded[i];
        heuristic[n] = Math.max(heuristic[n], total - g[n]);
      }
      // The new prefix is itself optimal, so all of its suffixes are exact, too.
      for (let i = 1; i < nodes.length; i++) {
        const a = nodes[i - 1], b = nodes[i];
        heuristic[a] = total - g[a];
        next[a] = byDrop[b] ? -b - 1 : b + 1;
      }
      for (let n = end; n !== e;) {
        const link = next[n];
        n = Math.abs(link) - 1;
        nodes.push(n);
        byDrop[n] = link < 0 ? 1 : 0;
      }
    }
    // pull the string tight, but never across a drop
    const out: Way[] = [];
    for (let i = 0; i < nodes.length - 1;) {
      let j = i + 1;
      if (byDrop[nodes[j]]) { out.push(this.vec(nodes[i]), { ...this.vec(nodes[j]), drop: true }); i = j; continue; }
      while (j + 1 < nodes.length && !byDrop[nodes[j + 1]] && this.lineClear(this.vec(nodes[i]), this.vec(nodes[j + 1]))) j++;
      out.push(this.vec(nodes[j]));
      i = j;
    }
    if (!out.length) out.push(this.vec(e));
    return out;
  }
}

/** the floor of a column within `step` of a height, or -1 */
export function floorAt(d: FlatData, i: number, k: number, y: number, step = STEP): number {
  if (i < 0 || k < 0 || i >= d.nx || k >= d.nz) return -1;
  let best = -1, off = step;
  for (let c = k * d.nx + i, n = d.first[c]; n < d.first[c + 1]; n++) { const e = Math.abs(d.y[n] - y); if (e <= off) { off = e; best = n; } }
  return best;
}
/** every floor's neighbours; a corner counts only when both its sides do, so nobody cuts one */
export function sides(d: FlatData, col: Uint32Array): Int32Array {
  const out = new Int32Array(d.y.length * 8).fill(-1);
  for (let n = 0; n < d.y.length; n++) {
    const i = col[n] % d.nx, k = Math.floor(col[n] / d.nx);
    for (let s = 0; s < 8; s++) {
      if (s >= 4 && (out[n * 8 + s - 4] < 0 || out[n * 8 + ((s - 3) % 4)] < 0)) continue;
      out[n * 8 + s] = floorAt(d, i + DIRS[s][0], k + DIRS[s][1], d.y[n]);
    }
  }
  return out;
}
export { MAX_FALL };
