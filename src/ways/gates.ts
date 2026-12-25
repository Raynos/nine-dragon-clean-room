// The city as few enough points to plan a long trip over: where one piece of ground touches the next. Made from tiles alone, when
// the game is built or in a worker when a tile has changed; all of it stays in memory, so a trip can be planned to anywhere.
import type { Vec } from '../core/hook';
import { CELLS, type CellId } from '../core/space';
import { FloorHeap, PITCH } from '../ground/flat-nav';
import { M } from '../metrics';
import type { TileNav } from './nav';
import { LINE, ORIGIN, SIDE } from './tiles';
import { endless } from '../core/ends';

/** a way from a piece of ground of this tile to one of another, or down off an edge to another of its own */
export interface Gate { a: Vec; from: number; cell: CellId; b: Vec; to: number; cost: number; drop?: true }
/** one tile's: its gates out */
export interface Gates { out: Gate[] }
/** along a border one gate stands for so many metres */
const STRETCH = 8;

const at = (c: number, cm: number): Vec => ({ x: ORIGIN + (c % LINE) * PITCH, y: cm / 100, z: ORIGIN + Math.floor(c / LINE) * PITCH });

/** `nav` holds the tile and every tile round it */
export function gatesOf(nav: TileNav, id: CellId): Gates {
  const t = nav.tile(id)!, [i, j, k] = id.split(',').map(Number), foot = j * M.cellSize * 100, best = new Map<string, Gate & { off: number }>();
  const put = (key: string, g: Gate, off: number): void => { const was = best.get(key); if (!was || off < was.off) best.set(key, { ...g, off }); };
  const middle = STRETCH / PITCH / 2, part = (v: number): [number, number] => [Math.floor(v / (STRETCH / PITCH)), Math.abs((v % (STRETCH / PITCH)) - middle)];
  for (let c = 0; c < SIDE * SIDE; c++) for (let n = t.first[c]; n < t.first[c + 1]; n++) {
    const x = c % SIDE, z = Math.floor(c / SIDE), col = i * SIDE + x + (k * SIDE + z) * LINE, y = foot + t.cm[n], here = nav.code(id, n);
    if (nav.shut(here)) continue;
    for (const to of nav.beside(here)) {
      if (to < 0) continue;
      const other = nav.where(to); if (other.cell === id) continue;
      const [px, ox] = part(x), [pz, oz] = part(z), a = at(col, y), b = nav.point(to);
      put(`${t.piece[n]} ${other.cell} ${other.piece} ${px} ${pz}`, { a, from: t.piece[n], cell: other.cell, b, to: other.piece, cost: Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) }, ox + oz);
    }
  }
  const colOf = new Int32Array(t.cm.length); for (let c = 0; c < SIDE * SIDE; c++) colOf.fill(c, t.first[c], t.first[c + 1]);
  for (let d = 0; d < t.drops.length; d += 3) {
    const n = t.drops[d], to = nav.floor(t.drops[d + 1] % LINE, Math.floor(t.drops[d + 1] / LINE), t.drops[d + 2] / 100, 0.1); if (to < 0 || nav.shut(nav.code(id, n))) continue;
    const other = nav.where(to); if (other.cell === id && other.piece === t.piece[n]) continue;
    const x = colOf[n] % SIDE, z = Math.floor(colOf[n] / SIDE), [px, ox] = part(x), [pz, oz] = part(z), a = at(i * SIDE + x + (k * SIDE + z) * LINE, foot + t.cm[n]);
    put(`d ${t.piece[n]} ${other.cell} ${other.piece} ${px >> 1} ${pz >> 1}`, { a, from: t.piece[n], cell: other.cell, b: nav.point(to), to: other.piece, cost: 2 + a.y - t.drops[d + 2] / 100, drop: true }, ox + oz);
  }
  return { out: [...best.values()].map(({ off: _, ...g }) => g) };
}

/** a lift, a train, a rope: from one place to stand to another, for so many metres' worth of walking */
export interface Ride { id: string; from: Vec; to: Vec; cost: number }
/** what a trip is made of: walk to `at`; then, if `by`, this ride or a drop takes him to `then` */
export interface Leg { at: Vec; then?: Vec; by?: string }

/** walking is never quite straight: what a straight line between two gates of one piece is taken as */
const BENDS = 1.15;
/** more than all the gates of the city met again and again; more than any trip has legs */ const TURNS = 200_000, LEGS = 5000;
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

interface Edge { a: Vec; b: Vec; /** the piece it leads to */ key: string; cost: number; by?: string; /** of the search that met it last */ run: number; g: number; last: Edge | null; done: boolean }
/** All the gates there are, by the piece they lead out of. A tile that changes changes only its own. */
export class Trips {
  private readonly out = new Map<string, Edge[]>();
  private readonly keys = new Map<CellId, string[]>();
  private readonly rides: { id: string; from: string; edge: Edge }[] = [];
  private run = 0;
  size = 0;
  private put(key: string, a: Vec, b: Vec, to: string, cost: number, by?: string): Edge {
    const e: Edge = { a, b, key: to, cost, ...(by ? { by } : {}), run: 0, g: 0, last: null, done: false }, l = this.out.get(key); if (l) l.push(e); else this.out.set(key, [e]); this.size++;
    return e;
  }
  set(id: CellId, g: Gates | null): void {
    for (const k of this.keys.get(id) ?? []) { const l = this.out.get(k); if (!l) continue; const stay = l.filter((e) => this.rides.some((r) => r.edge === e)); this.size -= l.length - stay.length; if (stay.length) this.out.set(k, stay); else this.out.delete(k); }
    this.keys.delete(id); if (!g) return;
    const keys = new Set<string>(); for (const o of g.out) { const k = `${id}/${o.from}`; keys.add(k); this.put(k, o.a, o.b, `${o.cell}/${o.to}`, o.cost, o.drop ? 'drop' : undefined); }
    this.keys.set(id, [...keys]);
  }
  /** `pieceAt`: the piece of ground at a point (TileNav.pieceAt), or null when there is none. (A tile felt anew numbers its pieces
   *  anew: put the rides that touch it in again.) */
  addRide(r: Ride, pieceAt: (p: Vec) => string | null): boolean { const from = pieceAt(r.from), to = pieceAt(r.to); if (!from || !to) return false; this.rides.push({ id: r.id, from, edge: this.put(from, r.from, r.to, to, r.cost, r.id) }); return true; }
  dropRide(id: string): void { for (let i = this.rides.length; i--;) { const r = this.rides[i]; if (r.id !== id) continue; const l = this.out.get(r.from); if (l?.includes(r.edge)) { l.splice(l.indexOf(r.edge), 1); this.size--; } this.rides.splice(i, 1); } }

  /** From a point on one piece to a point on another. Null: no way at all. */
  plan(from: Vec, fromKey: string, to: Vec, toKey: string, /** never down off an edge */ walks = false): Leg[] | null {
    if (fromKey === toKey) return [{ at: to }];
    const run = ++this.run, heap = new FloorHeap(), met: Edge[] = [];
    let end: Edge | null = null, least = Infinity;
    const leave = (key: string, at: Vec, g: number, last: Edge | null): void => {
      for (const e of this.out.get(key) ?? []) {
        if (walks && e.by === 'drop') continue;
        const cost = g + far(at, e.a) * BENDS + e.cost; if (e.run === run && (e.done || e.g <= cost)) continue;
        e.run = run; e.g = cost; e.last = last; e.done = false; met.push(e); heap.push(cost + far(e.b, to), met.length - 1);
      }
    };
    leave(fromKey, from, 0, null);
    let n = 0; while (heap.size) {
      if (++n > TURNS) { endless('a trip over the gates', TURNS); break; } const e = met[heap.pop()]; if (heap.poppedCost >= least) break;
      if (e.done) continue; e.done = true;
      if (e.key === toKey) { const c = e.g + far(e.b, to) * BENDS; if (c < least) { least = c; end = e; } }
      leave(e.key, e.b, e.g, e);
    }
    if (!end) return null;
    const legs: Leg[] = [{ at: to }]; for (let e: Edge | null = end; e && legs.length <= LEGS; e = e.last) legs.push(e.by ? { at: e.a, then: e.b, by: e.by } : { at: e.b });
    if (legs.length > LEGS) { endless('the legs of a trip', LEGS); return null; } return legs.reverse();
  }
}
export const cellsRound = (id: CellId): CellId[] => { const [i, j, k] = id.split(',').map(Number), out: CellId[] = []; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (let c = k - 1; c <= k + 1; c++) if (Math.min(a, b, c) >= 0 && Math.max(a, b, c) < CELLS) out.push(`${a},${b},${c}`); return out; };
