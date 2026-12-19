/**
 * The walk graph of the generated city: a node for every 2 m tile of ground and every piece to stand on, an
 * edge for every step, jump, hook, drop and updraft the kit was built for. Rides never count. It is careful:
 * it knows no gap jump, no glide and no luck, so what it finds reachable is.
 */
import type { CityState, Vec3 } from '../city/types';
import type { Net } from '../city/types';
import { M } from '../metrics';
import { colOf, DECK, mid, SIDE, STOREY, type Floor } from './columns';
import type { City } from './generate';
import { JUMP, type KitAnchor, type Piece } from './kit';

export interface GroundNode { readonly at: Vec3; readonly id: string; readonly kind: Floor['kind'] | 'piece' | 'net' }
const HEADROOM = 1.8;
/** A body stands this far over an edge. */
const LEAN = 0.4;

export class Ground {
  readonly nodes: GroundNode[] = [];
  /** first node of each column's floors */
  private readonly base = new Int32Array(SIDE * SIDE + 1);
  private readonly pieceAt = new Map<string, number>();
  readonly anchors: KitAnchor[] = [];
  readonly pieces: Piece[] = [];
  /** pieces by the columns they lie over */
  private readonly piecesBy = new Map<number, { node: number; p: Piece }[]>();

  constructor(readonly city: City, ids: Iterable<import('../core/space').CellId>) {
    const cols = city.kit.columns;
    for (let i = 0; i < SIDE; i++) for (let j = 0; j < SIDE; j++) {
      this.base[i * SIDE + j] = this.nodes.length;
      for (const f of cols.at(i, j).floors) this.nodes.push({ at: [mid(i), f.y, mid(j)], id: f.id || f.kind, kind: f.kind });
    }
    this.base[SIDE * SIDE] = this.nodes.length;
    for (const id of ids) {
      const [ci, cj, ck] = id.split(',').map(Number), n = M.cellSize / 2;
      const kit = city.kit.of(id, ci * n, ck * n, cj * M.cellSize, (cj + 1) * M.cellSize, n);
      this.anchors.push(...kit.anchors);
      this.pieces.push(...kit.pieces);
    }
    for (const p of this.pieces) {
      if (p.kind === 'pipe') continue;
      this.pieceAt.set(p.id, this.nodes.length);
      const r = (p.length + p.width) / 2 + LEAN;
      for (let i = colOf(p.x - r); i <= colOf(p.x + r); i++) for (let j = colOf(p.z - r); j <= colOf(p.z + r); j++) {
        const key = i * SIDE + j, list = this.piecesBy.get(key), one = { node: this.nodes.length, p };
        if (list) list.push(one); else this.piecesBy.set(key, [one]);
      }
      this.nodes.push({ at: [p.x, p.y, p.z], id: p.id, kind: 'piece' });
    }
    for (const n of city.plan.nets) {
      this.pieceAt.set(n.id, this.nodes.length);
      const c = n.poly.reduce((s, p) => [s[0] + p[0] / n.poly.length, s[1] + p[1] / n.poly.length], [0, 0]);
      this.nodes.push({ at: [c[0], n.y, c[1]], id: n.id, kind: 'net' });
    }
  }

  node(i: number, j: number, n: number): number { return this.base[i * SIDE + j] + n; }
  /** The ground under a point: the tile or piece a body there stands on or falls to. */
  under(x: number, y: number, z: number, nets = false): number | null {
    const i = colOf(x), j = colOf(z);
    if (i < 0 || j < 0 || i >= SIDE || j >= SIDE) return null;
    const cols = this.city.kit.columns;
    let best: number | null = null, top = -Infinity;
    cols.at(i, j).floors.forEach((f, n) => { if (f.y <= y + 0.9 && f.y > top) { top = f.y; best = this.node(i, j, n); } });
    // (leaning out over an edge: the tile beside is what holds them)
    for (let a = colOf(x - LEAN); a <= colOf(x + LEAN); a++) for (let b = colOf(z - LEAN); b <= colOf(z + LEAN); b++) {
      if ((a !== i || b !== j) && a >= 0 && b >= 0 && a < SIDE && b < SIDE) cols.at(a, b).floors.forEach((f, n) => { if (f.y <= y + 0.5 && f.y > top + 0.5 && y - f.y < 1) { top = f.y; best = this.node(a, b, n); } });
    }
    for (const { node, p } of this.piecesBy.get(i * SIDE + j) ?? []) {
      const dx = x - p.x, dz = z - p.z, along = Math.abs(dx * p.ax + dz * p.az), side = Math.abs(dz * p.ax - dx * p.az);
      if (p.y <= y + 0.9 && p.y > top && along < p.length / 2 + LEAN && side < p.width / 2 + LEAN) { top = p.y; best = node; }
    }
    // (a ride's platform reaches a little past its tiles)
    for (const s of this.city.stops) if (s.y + s.hy > top + 1.6 && Math.abs(s.y + s.hy - y) < 0.5 && Math.hypot(s.x - x, s.z - z) < Math.hypot(s.hx, s.hz) + LEAN) {
      let d = 3;
      for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) cols.at(a, b).floors.forEach((f, n) => { const r = Math.hypot(mid(a) - x, mid(b) - z); if (Math.abs(f.y - y) < 0.6 && r < d) { d = r; top = f.y; best = this.node(a, b, n); } });
    }
    if (nets) for (const n of this.city.plan.nets) if (n.y <= y + 0.9 && n.y > top && this.held(n, x, z)) { top = n.y; best = this.pieceAt.get(n.id)!; }
    return best;
  }

  /** A body at this spot stands on a pipe. */
  pipe(x: number, y: number, z: number): boolean {
    return this.pieces.some((p) => p.kind === 'pipe' && Math.abs(p.y - y) < 0.3 && Math.abs((x - p.x) * p.ax + (z - p.z) * p.az) < p.length / 2 + LEAN && Math.abs((z - p.z) * p.ax - (x - p.x) * p.az) < p.width / 2 + LEAN);
  }
  /** A body at this spot stands on the net, or leans over its edge. */
  private held(n: Net, x: number, z: number): boolean {
    for (const dx of [0, -LEAN, LEAN]) for (const dz of [0, -LEAN, LEAN]) if (this.city.netAt(n, mid(colOf(x + dx)), mid(colOf(z + dz)))) return true;
    return false;
  }

  private hooks: Map<string, KitAnchor> | null = null;
  /** The anchor that takes you from one node to the other, if that is how. */
  hooked(a: number, b: number): KitAnchor | undefined {
    if (!this.hooks) {
      this.hooks = new Map();
      for (const k of this.anchors) { const [p, q] = this.ends(k); if (p !== null && q !== null) this.hooks.set(`${p} ${q}`, k); }
    }
    return this.hooks.get(`${a} ${b}`);
  }
  /** The nodes an anchor is thrown from and lands on. */
  ends(a: KitAnchor): [number | null, number | null] {
    const off = a.off ?? a.net;
    return [off ? this.pieceAt.get(off) ?? null : this.under(...a.from), a.on ? this.pieceAt.get(a.on) ?? null : this.under(...a.land)];
  }
  /** Fewest steps from one node to another, or null. `not` holds steps to leave out, as "a b". */
  static way(out: readonly number[][], from: number, to: number, not?: ReadonlySet<string>): number[] | null {
    const prev = new Int32Array(out.length).fill(-1), queue = [from];
    prev[from] = from;
    for (const k of queue) {
      if (k === to) { const way = [to]; while (way[0] !== from) way.unshift(prev[way[0]]); return way; }
      for (const n of out[k]) if (prev[n] < 0 && !not?.has(`${k} ${n}`)) { prev[n] = k; queue.push(n); }
    }
    return null;
  }

  /** All edges in a state of the story, as two lists: to[k] and from[k]. */
  edges(state: CityState): { out: number[][]; back: number[][] } {
    const cols = this.city.kit.columns, out: number[][] = this.nodes.map(() => []), back: number[][] = this.nodes.map(() => []);
    const shut = new Set(this.city.plan.links.filter((l) => !l.needs.every((n) => state[n])).map((l) => l.id));
    const add = (a: number, b: number): void => {
      if (shut.has(this.nodes[a].id) || shut.has(this.nodes[b].id)) return;
      out[a].push(b); back[b].push(a);
    };
    const nets = state.netsCut ? [] : this.city.plan.nets;
    const drop = (a: number, y0: number, i: number, j: number, n: number, y1: number): void => {
      // a net in the Throat catches what falls
      const x = mid(i), z = mid(j);
      for (const net of [...nets].sort((p, q) => q.y - p.y)) {
        if (net.y <= y0 + 0.45 && net.y > y1 && this.city.netAt(net, x, z)) return add(a, this.pieceAt.get(net.id)!);
      }
      add(a, this.node(i, j, n));
    };
    const room = (i: number, j: number, lo: number, hi: number, own: Floor | null): boolean => {
      const c = cols.at(i, j);
      for (let k = Math.floor(lo / STOREY); k <= Math.floor(hi / STOREY); k++) if (!c.open[k]) return false;
      return !c.floors.some((g) => g !== own && g.y - (g.ground ? g.y % STOREY : DECK) < hi && g.y > lo);
    };
    for (let i = 0; i < SIDE; i++) for (let j = 0; j < SIDE; j++) {
      const here = cols.at(i, j);
      here.floors.forEach((f, n) => {
        const me = this.node(i, j, n);
        if (!room(i, j, f.y + 0.1, f.y + HEADROOM, f)) return;
        for (const [di, dj, p, q, cp, cq] of [[0, -1, 0, 1, 3, 2], [1, 0, 1, 2, 0, 3], [0, 1, 2, 3, 1, 0], [-1, 0, 3, 0, 2, 1]] as const) {
          const a = i + di, b = j + dj;
          if (a < 0 || b < 0 || a >= SIDE || b >= SIDE) continue;
          const next = cols.at(a, b), e1 = (f.corners[p] + f.corners[q]) / 2;
          let landed = false;
          for (let m = next.floors.length - 1; m >= 0; m--) {
            const g = next.floors[m], e2 = (g.corners[cp] + g.corners[cq]) / 2, up = e2 - e1;
            if (up > JUMP + 0.05) continue;
            const top = Math.max(e1, e2);
            if (up > 0.45) {
              // up a ledge: air over both tiles to rise through
              if (room(i, j, f.y + 0.1, e2 + HEADROOM, f) && room(a, b, g.y + 0.1, g.y + HEADROOM, g)) add(me, this.node(a, b, m));
              continue;
            }
            if (landed) break;
            landed = true;
            if (room(a, b, Math.max(top, g.y) + 0.1, top + HEADROOM, g) && room(i, j, Math.max(top, f.y) + 0.1, top + HEADROOM, f)) drop(me, e1, a, b, m, g.y);
          }
        }
      });
    }
    // hooks, and off a piece by its edge
    for (const a of this.anchors) {
      if (a.needs.some((n) => !state[n]) || (a.net && state.netsCut)) continue;
      const [from, to] = this.ends(a);
      if (from !== null && to !== null) add(from, to);
    }
    for (const p of this.pieces) {
      const me = this.pieceAt.get(p.id);
      if (me === undefined) continue;
      for (const [s, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const x = p.x + p.ax * s * (p.length / 2 + 1) - p.az * w * (p.width / 2 + 1), z = p.z + p.az * s * (p.length / 2 + 1) + p.ax * w * (p.width / 2 + 1);
        if (!cols.clear(x, p.y + 1, z)) continue;
        const i = colOf(x), j = colOf(z), fs = cols.at(i, j).floors;
        for (let n = fs.length - 1; n >= 0; n--) if (fs[n].y <= p.y + 0.5) { drop(me, p.y, i, j, n, fs[n].y); break; }
      }
    }
    for (const u of this.city.drafts) {
      if (u.needs.some((n) => !state[n])) continue;
      const l = this.city.plan.links.find((k) => k.id === u.id)!, to = this.under(...l.b.at);
      for (let i = colOf(u.x - u.r); i <= colOf(u.x + u.r); i++) for (let j = colOf(u.z - u.r); j <= colOf(u.z + u.r); j++) {
        if (Math.hypot(mid(i) - u.x, mid(j) - u.z) > u.r + 1) continue;
        cols.at(i, j).floors.forEach((f, n) => { if (f.y >= u.y0 - 1 && f.y < l.b.at[1] && to !== null) add(this.node(i, j, n), to); });
      }
    }
    // off a net onto the tiles round its edge
    for (const net of nets) {
      const me = this.pieceAt.get(net.id)!, xs = net.poly.map((p) => p[0]), zs = net.poly.map((p) => p[1]);
      for (let i = colOf(Math.min(...xs)); i <= colOf(Math.max(...xs)); i++) for (let j = colOf(Math.min(...zs)); j <= colOf(Math.max(...zs)); j++) {
        if (!this.city.netAt(net, mid(i), mid(j))) continue;
        for (const [di, dj] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) cols.at(i + di, j + dj).floors.forEach((f, n) => {
          const up = f.y - net.y;
          if (up > -0.5 && up <= JUMP && room(i, j, net.y + 0.1, Math.max(f.y, net.y) + HEADROOM, null) && room(i + di, j + dj, f.y + 0.1, f.y + HEADROOM, f)) add(me, this.node(i + di, j + dj, n));
        });
      }
    }
    return { out, back };
  }

  static flood(edges: readonly number[][], from: number): Uint8Array {
    const seen = new Uint8Array(edges.length), queue = [from];
    seen[from] = 1;
    for (const k of queue) for (const n of edges[k]) if (!seen[n]) { seen[n] = 1; queue.push(n); }
    return seen;
  }
}
