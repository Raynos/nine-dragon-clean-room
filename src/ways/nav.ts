// The way over ground that is in tiles (tiles.ts): the same three answers as FlatNav, from whichever tiles are in. Nothing is
// worked out when a tile comes in: neighbours are looked up as a search meets them. A floor can be shut at once when a building
// falls, and a tile can be put in again over the old one when a worker has felt it anew.
//
// A search never looks further than the tiles that are in. For a trip across the city ask `trip`, which plans over gates (gates.ts).
import type { Vec } from '../core/hook';
import { CELLS, type CellId } from '../core/space';
import { DIRS, FloorHeap, PITCH, STEP } from '../ground/flat-nav';
import type { Nav, Way } from '../foes/nav';
import { M } from '../metrics';
import { Trips, type Gates, type Leg } from './gates';
import { COLS, LINE, ORIGIN, SIDE, type Tile } from './tiles';
import { endless, real } from '../core/ends';

/** a floor's number: its cell's times this, and its place in the tile. (a tile has 16,384 columns: 2 million floors is 128 to each) */
const ROOM = 1 << 21;
const S = M.cellSize;
/** a step up or down in cm, and each of the eight sides as a column further on in the same tile */
/** so many floors round him are looked at first (ask) */ const ROUND = 4000;
/** more than any way across the city needs: floors looked at in one go, corners of one way, steps along one line */ const FLOORS = 400_000, NODES = 200_000, STEPS = 20_000;
const REACH = Math.round(STEP * 100), BY = DIRS.map(([x, z]) => z * SIDE + x);
/** what a search writes on the floors it meets */
interface Marks { g: Float32Array; h: Float32Array; seen: Uint32Array; from: Int32Array; byDrop: Uint8Array }
interface In { id: CellId; t: Tile; /** the column of each floor */ col: Uint16Array; shut: Uint8Array | null; dropAt: Map<number, number[]>; /** for searches done at once, and for the one that goes on over many frames */ marks: [Marks | null, Marks | null] }
export type Found = Way[] | null;
/** m to each side: does he stand in it there? What is narrow from two sides is shut. The cost of a narrow floor, in m; what is written down for a floor: shut, or narrow with something on that side */ const BESIDE = 0.101, DEAR = 3, SHUT = 1, NARROW = 32, SIDES = [[1, 0, 2], [-1, 0, 4], [0, 1, 8], [0, -1, 16]] as const;
/** asked for each floor in the box: does he who stands on it stand in the thing? */
type On = (x: number, y: number, z: number) => boolean;

/** may this box shut something in that tile? */
const touches = (id: CellId, { min, max }: { min: Vec; max: Vec }): boolean => { const [i, j, k] = id.split(',').map(Number) as [number, number, number], x = ORIGIN + i * S, z = ORIGIN + k * S; return max.x >= x - PITCH && min.x <= x + S + PITCH && max.y >= j * S && min.y <= (j + 1) * S && max.z >= z - PITCH && min.z <= z + S + PITCH; };

export class TileNav implements Nav {
  private readonly tiles: (In | null)[] = new Array<In | null>(CELLS ** 3).fill(null);
  private readonly side = new Int32Array(8);
  private readonly now = new Search(this, 0);
  private readonly slow = new Search(this, 1);
  private readonly queue: { a: Vec; b: Vec; done: (way: Found, /** no way: the floor it got to that lies nearest to where he wants to go */ near?: Vec) => void; walks: boolean; most: number }[] = [];
  /** counts whatever changes the ground: a search that goes on over frames begins again */
  changes = 0;
  readonly trips = new Trips();
  /** the same floors further round him (wide.ts): what shuts here shuts there as well */ far: TileNav | null = null;
  /** begins those, and shuts in them all that was shut here before */ widens(): TileNav { const far = this.far = new TileNav(); for (const c of this.closed) far.close(c.min, c.max, c.by, c.on, c.core); return far; }

  private static slot(id: CellId): number { const [i, j, k] = id.split(',').map(Number); return (i * CELLS + j) * CELLS + k; }
  put(id: CellId, t: Tile): void {
    const n = t.cm.length, col = new Uint16Array(n), dropAt = new Map<number, number[]>();
    if (n >= ROOM) throw new Error('too many floors in one tile');
    for (let c = 0; c < COLS; c++) if (t.first[c + 1] > t.first[c]) col.fill(c, t.first[c], t.first[c + 1]);
    for (let d = 0; d < t.drops.length; d += 3) { const l = dropAt.get(t.drops[d]); if (l) l.push(d); else dropAt.set(t.drops[d], [d]); }
    this.tiles[TileNav.slot(id)] = { id, t, col, shut: null, dropAt, marks: [null, null] }; this.changes++;
    for (const c of this.closed) this.shutIn(c.min, c.max, c.on, id, c.core);
  }
  drop(id: CellId): void { this.tiles[TileNav.slot(id)] = null; this.changes++; }
  tile(id: CellId): Tile | null { return this.tiles[TileNav.slot(id)]?.t ?? null; }
  get loaded(): CellId[] { return this.tiles.flatMap((t) => (t ? [t.id] : [])); }
  get floors(): number { return this.tiles.reduce((n, t) => n + (t?.t.cm.length ?? 0), 0); }

  // ---- floors by number
  code(id: CellId, n: number): number { return TileNav.slot(id) * ROOM + n; }
  /** the tile a floor is in, and its marks for a kind of search */
  at(f: number): In { return this.tiles[Math.floor(f / ROOM)]!; }
  marks(f: number, lane: 0 | 1): Marks {
    const t = this.at(f), n = t.t.cm.length;
    return (t.marks[lane] ??= { g: new Float32Array(n), h: new Float32Array(n), seen: new Uint32Array(n), from: new Int32Array(n), byDrop: new Uint8Array(n) });
  }
  high(f: number): number { return this.y(Math.floor(f / ROOM), f % ROOM); }
  private y(c: number, n: number): number { return (Math.floor(c / CELLS) % CELLS) * S + this.tiles[c]!.t.cm[n] / 100; }
  point(f: number): Vec {
    const c = Math.floor(f / ROOM), n = f % ROOM, col = this.tiles[c]!.col[n];
    return { x: ORIGIN + (Math.floor(c / (CELLS * CELLS)) * SIDE + (col % SIDE)) * PITCH, y: this.y(c, n), z: ORIGIN + ((c % CELLS) * SIDE + Math.floor(col / SIDE)) * PITCH };
  }
  where(f: number): { cell: CellId; piece: number } { const t = this.tiles[Math.floor(f / ROOM)]!; return { cell: t.id, piece: t.t.piece[f % ROOM] }; }
  shut(f: number): boolean { return (this.tiles[Math.floor(f / ROOM)]!.shut?.[f % ROOM]! & SHUT) === SHUT; }
  /** something stands so near it that he may only just get by: the way goes there if there is no better one */ narrow(f: number): boolean { return (this.tiles[Math.floor(f / ROOM)]!.shut?.[f % ROOM] ?? 0) > SHUT && !this.shut(f); }
  /** the open floor of a lattice column nearest a height, within `step`; -1: none, or its tile is not in */
  floor(I: number, K: number, y: number, step: number): number {
    if (I < 0 || K < 0 || I >= LINE || K >= LINE) return -1;
    const i = I >> 7, k = K >> 7, c = (K & (SIDE - 1)) * SIDE + (I & (SIDE - 1));
    let best = -1, off = step + 1e-9;
    for (let j = Math.max(0, Math.floor((y - step) / S)), e = Math.min(CELLS - 1, Math.floor((y + step) / S)); j <= e; j++) {
      const s = (i * CELLS + j) * CELLS + k, t = this.tiles[s]; if (!t) continue;
      const { first, cm } = t.t;
      for (let n = first[c]; n < first[c + 1]; n++) { const d = Math.abs(j * S + cm[n] / 100 - y); if (d < off && !(t.shut && t.shut[n]! & SHUT)) { off = d; best = s * ROOM + n; } }
    }
    return best;
  }
  /** the floors on its eight sides, -1 where there is none; a corner counts only when both its sides do. The same array every time */
  beside(f: number): Int32Array {
    const c = Math.floor(f / ROOM), n = f % ROOM, t = this.tiles[c]!, col = t.col[n], x = col & (SIDE - 1), z = col >> 7, out = this.side, cm = t.t.cm[n];
    // nearly always all its sides are in its own tile: then it is a look at a few numbers next to one another
    if (x > 0 && z > 0 && x < SIDE - 1 && z < SIDE - 1 && cm > REACH && cm < S * 100 - REACH) {
      const own = c * ROOM;
      for (let s = 0; s < 8; s++) {
        if (s >= 4 && (out[s - 4] < 0 || out[(s - 3) & 3] < 0)) { out[s] = -1; continue; }
        const to = col + BY[s]; let best = -1, off = REACH + 1;
        for (let m = t.t.first[to], e = t.t.first[to + 1]; m < e; m++) { const d = Math.abs(t.t.cm[m] - cm); if (d < off && !(t.shut && t.shut[m]! & SHUT)) { off = d; best = own + m; } }
        out[s] = best;
      }
      return out;
    }
    const I = Math.floor(c / (CELLS * CELLS)) * SIDE + x, K = (c % CELLS) * SIDE + z, y = this.y(c, n);
    for (let s = 0; s < 4; s++) out[s] = this.floor(I + DIRS[s][0], K + DIRS[s][1], y, STEP);
    for (let s = 4; s < 8; s++) out[s] = out[s - 4] < 0 || out[(s - 3) % 4] < 0 ? -1 : this.floor(I + DIRS[s][0], K + DIRS[s][1], y, STEP);
    return out;
  }

  // ---- the three answers
  nearestId(p: Vec, r: number): number {
    if (!real(p, 'the city\'s floors')) return -1; const I = Math.round((p.x - ORIGIN) / PITCH), K = Math.round((p.z - ORIGIN) / PITCH), w = Math.ceil(r / PITCH);
    let best = -1, bd = r * r + 1e-6;
    for (let k = K - w; k <= K + w; k++) for (let i = I - w; i <= I + w; i++) {
      const dx = ORIGIN + i * PITCH - p.x, dz = ORIGIN + k * PITCH - p.z, flat = dx * dx + dz * dz; if (flat >= bd) continue;
      const f = this.floor(i, k, p.y, r); if (f < 0) continue;
      const d = flat + (this.y(Math.floor(f / ROOM), f % ROOM) - p.y) ** 2; if (d < bd) { bd = d; best = f; }
    }
    return best;
  }
  nearest(p: Vec, r = 2): Vec | null { const f = this.nearestId(p, r); return f < 0 ? null : this.point(f); }
  /** the name of the piece of ground at a point, for planning */
  pieceAt(p: Vec, r = 2.5): string | null { const f = this.nearestId(p, r); if (f < 0) return null; const w = this.where(f); return `${w.cell}/${w.piece}`; }

  lineClear(a: Vec, b: Vec, /** past what stands near, too */ narrowly = false): boolean {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (PITCH / 2)));
    if (n > STEPS) { endless('a line over the city\'s floors', STEPS); return false; } let y = a.y;
    for (let s = 0; s <= n; s++) {
      const f = this.floor(Math.round((a.x + ((b.x - a.x) * s) / n - ORIGIN) / PITCH), Math.round((a.z + ((b.z - a.z) * s) / n - ORIGIN) / PITCH), y, s ? STEP : STEP * 2);
      if (f < 0 || (!narrowly && s && s < n && this.narrow(f))) return false;
      y = this.y(Math.floor(f / ROOM), f % ROOM);
    }
    return Math.abs(y - b.y) <= STEP * 2;
  }

  /** how many floors the last search looked at */
  get looked(): number { return this.now.looked; }
  /** At once. `most`: floors looked at before it gives up, so that a wish can never hold a frame. For the long way, `ask` */
  path(a: Vec, b: Vec, most = 20_000, /** never down off an edge */ walks = false): Found { this.now.begin(a, b, most, walks); return this.now.step(Infinity) as Found; }
  /** The same, but a few floors a tick, one asking after another. `done` is called from work() */
  ask(a: Vec, b: Vec, done: (way: Found, /** no way: the floor it got to that lies nearest to where he wants to go */ near?: Vec) => void, /** on his feet all the way: never down off an edge */ walks = false, /** floors looked at before it gives up: it holds up whoever asks after it */ most = Infinity): void { this.queue.push({ a: { ...a }, b: { ...b }, done, walks, most }); }
  get waiting(): number { return this.queue.length; }
  private asked = -1;
  /** once a tick: 300 floors take about 0.5 ms (measured on a fast Mac while others worked) */
  work(floors = 300): void {
    const q = this.queue[0]; if (!q) return;
    if (this.asked !== this.changes) { this.slow.begin(q.a, q.b, q.most, q.walks); this.asked = this.changes; }
    const way = this.slow.step(floors); if (way === undefined) return;
    this.queue.shift(); this.asked = -1; q.done(way, way ? undefined : this.slow.nearest);
  }
  /** (about 0.2 ms with 400 gates) A trip as far as anywhere: legs over gates and rides. Walk to each leg's `at` with path(), whose tiles are in by the time he is near.
   *  `toKey`: the piece the goal is on, for a goal whose tile is not in. */
  trip(a: Vec, b: Vec, toKey = this.pieceAt(b)): Leg[] | null { const from = this.pieceAt(a); return from && toKey ? this.trips.plan(a, from, b, toKey) : null; }

  // ---- what changes
  private closed: { min: Vec; max: Vec; by: string; on?: On; core?: On }[] = [];
  /** Something has fallen: nobody walks on these floors any more, from this moment, also when a tile has been away and comes back. The
   *  box is of what was lost, a hand's width over its top. `by`: whose it was, to open it again
   *  (and before a tile felt anew is put in: that one knows what is gone) */
  close(min: Vec, max: Vec, by = '', /** only these floors within the box: for what stands askew or leans */ on?: On, /** and of them only these for good, the others are narrow */ core?: On): number { this.far?.close(min, max, by, on, core); this.closed.push({ min: { ...min }, max: { ...max }, by, on, core }); return this.shutIn(min, max, on, undefined, core); }
  open(by: string): void { for (const _ of this.opening(by)) { /* all of it now */ } }
  /** the same tile by tile (core/breath.ts), and only those that its boxes touch: what else is shut in them is shut anew. (All tiles and all boxes of the city took a picture 8 to 17 ms for each district that left) */
  *opening(by: string): Generator<undefined, void> {
    if (this.far) yield* this.far.opening(by);
    const its = this.closed.filter((c) => c.by === by); this.closed = this.closed.filter((c) => c.by !== by); this.changes++;
    for (const t of this.tiles) if (t?.shut && its.some((c) => touches(t.id, c))) { t.shut = null; for (const c of this.closed) if (touches(t.id, c)) this.shutIn(c.min, c.max, c.on, t.id, c.core); this.changes++; yield; }
  }
  private shutIn(min: Vec, max: Vec, there?: On, only?: CellId, core?: On): number {
    let n = 0; this.changes++;
    const on = (v: number) => (v - ORIGIN) / PITCH, I0 = Math.max(0, Math.ceil(on(min.x))), I1 = Math.min(LINE - 1, Math.floor(on(max.x))), K0 = Math.max(0, Math.ceil(on(min.z))), K1 = Math.min(LINE - 1, Math.floor(on(max.z)));
    /* (one tile alone: only its own columns) */ const [oi, oj, ok] = only ? only.split(',').map(Number) as [number, number, number] : [-1, -1, -1], A0 = only ? Math.max(I0, oi * SIDE) : I0, A1 = only ? Math.min(I1, oi * SIDE + SIDE - 1) : I1, B0 = only ? Math.max(K0, ok * SIDE) : K0, B1 = only ? Math.min(K1, ok * SIDE + SIDE - 1) : K1;
    for (let j = Math.max(0, Math.floor(min.y / S)); j <= Math.min(CELLS - 1, Math.floor(max.y / S)); j++) if (!only || j === oj) for (let K = B0; K <= B1; K++) for (let I = A0; I <= A1; I++) {
      const t = this.tiles[((I >> 7) * CELLS + j) * CELLS + (K >> 7)]; if (!t || (only && t.id !== only)) continue;
      const c = (K & (SIDE - 1)) * SIDE + (I & (SIDE - 1));
      for (let f = t.t.first[c]; f < t.t.first[c + 1]; f++) { const y = j * S + t.t.cm[f] / 100; if (y >= min.y && y <= max.y && (!there || there(ORIGIN + I * PITCH, y, ORIGIN + K * PITCH))) { const all = t.shut ??= new Uint8Array(t.t.cm.length), x = ORIGIN + I * PITCH, z = ORIGIN + K * PITCH; if (!core || core(x, y, z)) all[f] = SHUT; else if (!(all[f]! & SHUT)) { let is = all[f]! | NARROW; for (const [dx, dz, bit] of SIDES) if (core(x + dx * BESIDE, y, z + dz * BESIDE)) is |= bit; all[f] = (is & 6) === 6 || (is & 24) === 24 ? SHUT : is; } n++; } }
    }
    return n;
  }
  gates(id: CellId, g: Gates | null): void { this.trips.set(id, g); }
}

/** One search for a way (A*), as many floors at a time as it is given. */
class Search {
  looked = 0;
  private readonly heap = new FloorHeap();
  private run = 0; private s = -1; private e = -1; private most = 0; private walks = false; /** it goes from the goal to him */ private turned = false; /** if the first look round him isn't enough, it begins from the other end, and may look at so many */ private then = 0; /** the floor nearest to the goal of all it looked at */ private best = -1; private off = Infinity;
  private gx = 0; private gy = 0; private gz = 0;
  constructor(private readonly nav: TileNav, private readonly lane: 0 | 1) {}
  begin(a: Vec, b: Vec, most: number, walks = false): void {
    const { nav, heap } = this; this.looked = 0; /* (or it named a floor of the last search, in a tile that is gone) */ this.best = -1; this.turned = false; this.walks = walks; this.most = most; heap.size = 0; this.run++;
    this.s = nav.nearestId(a, 2.5); this.e = nav.nearestId(b, 2.5); if (this.s < 0 || this.e < 0) return;
    // (on foot a way is the same both ways, and from the higher end it is found sooner: from the foot of a long stair all the ground at the river was looked over first, till the arrow's search gave
    // up. But first a little round him: on a ledge from where nothing leads on, that is all there is, and the answer comes at once)
    this.turned = false; this.then = 0; if (walks && most > ROUND && nav.high(this.s) < nav.high(this.e)) { this.then = most; this.most = ROUND; }
    this.sets();
  }
  /** (asked from the goal's end it says nothing about him) */ get nearest(): Vec | undefined { return this.turned || this.best < 0 ? undefined : this.nav.point(this.best); }
  private sets(): void {
    this.best = -1; this.off = Infinity;
    const { nav } = this;
    const g = nav.point(this.e); this.gx = g.x; this.gy = g.y; this.gz = g.z;
    this.reach(this.s, -1, 0, 0);
  }
  private reach(f: number, by: number, cost: number, drop: number): void {
    const m = this.nav.marks(f, this.lane), n = f % ROOM;
    if (m.seen[n] === this.run) { if (cost >= m.g[n] - 1e-4) return; }
    else {
      m.seen[n] = this.run;
      const c = Math.floor(f / ROOM), col = this.nav.at(f).col[n], x = ORIGIN + (Math.floor(c / (CELLS * CELLS)) * SIDE + (col & (SIDE - 1))) * PITCH - this.gx, z = ORIGIN + ((c % CELLS) * SIDE + (col >> 7)) * PITCH - this.gz, y = this.nav.high(f) - this.gy;
      m.h[n] = Math.sqrt(x * x + y * y + z * z);
    }
    if (m.h[n]! < this.off) { this.off = m.h[n]!; this.best = f; }
    m.g[n] = cost; m.from[n] = by; m.byDrop[n] = drop; this.heap.push(cost + m.h[n], f);
  }
  private says(f: number): string { const { x, y, z } = this.nav.point(f); return `${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}`; }
  /** undefined: not done yet */
  step(floors: number): Found | undefined {
    const { nav, heap, lane } = this; if (this.s < 0 || this.e < 0) return null;
    let turns = 0; for (let left = floors; heap.size;) {
      if (++turns > FLOORS) { endless('the way over the city\'s floors', FLOORS); return null; } const f = heap.pop(); if (f === this.e) return this.way();
      const m = nav.marks(f, lane), n = f % ROOM, cost = m.g[n]; if (heap.poppedCost > cost + m.h[n] + 1e-3) continue; // an old entry
      if (++this.looked > this.most) { if (!this.then) { if (lane) /* (a way that is only dear looks like none: whoever reads the log sees that the ground has grown too big for it) */ console.info(`The way from ${this.says(this.s)} to ${this.says(this.e)}: given up after ${this.most} floors`); return null; } this.most = this.then; this.then = 0; this.turned = true; [this.s, this.e] = [this.e, this.s]; heap.size = 0; this.run++; this.sets(); continue; }
      const side = nav.beside(f), y = nav.high(f); let dear = 1; for (let k = 0; k < 8; k++) if (side[k] < 0) { dear = 1.6; break; } // (a little off walls and edges)
      for (let k = 0; k < 8; k++) { const to = side[k]; if (to < 0) continue; const across = k < 4 ? PITCH : PITCH * Math.SQRT2, rise = nav.high(to) - y; this.reach(to, f, cost + (rise === 0 ? across : Math.sqrt(across * across + rise * rise)) * dear + (nav.narrow(to) ? DEAR : 0), 0); }
      const t = nav.at(f), drops = this.walks ? undefined : t.dropAt.get(n);
      if (drops) for (const d of drops) { const c = t.t.drops[d + 1], down = t.t.drops[d + 2] / 100, to = nav.floor(c % LINE, Math.floor(c / LINE), down, 0.1); if (to >= 0) this.reach(to, f, cost + 2 + y - down, 1); }
      if (--left <= 0) return undefined;
    }
    return null;
  }
  private way(): Way[] {
    const { nav, lane } = this, nodes: number[] = []; for (let f = this.e; f >= 0 && nodes.length <= NODES; f = nav.marks(f, lane).from[f % ROOM]) nodes.push(f);
    if (nodes.length > NODES) { endless('the corners of a way over the city\'s floors', NODES); return [nav.point(this.turned ? this.s : this.e)]; }
    if (!this.turned) nodes.reverse();
    // pull the string tight, but never across a drop
    const drop = (f: number): boolean => nav.marks(f, lane).byDrop[f % ROOM] === 1, out: Way[] = [];
    for (let i = 0; i < nodes.length - 1;) {
      let j = i + 1, tight = nav.narrow(nodes[i]) || nav.narrow(nodes[j]);
      if (drop(nodes[j])) { out.push(nav.point(nodes[i]), { ...nav.point(nodes[j]), drop: true }); i = j; continue; }
      while (j + 1 < nodes.length && !drop(nodes[j + 1]) && nav.lineClear(nav.point(nodes[i]), nav.point(nodes[j + 1]), tight ||= nav.narrow(nodes[j + 1]))) j++;
      out.push(nav.point(nodes[j])); i = j;
    }
    if (!out.length) out.push(nav.point(this.turned ? this.s : this.e));
    return out;
  }
}
