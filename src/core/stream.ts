// Cell streaming: the city comes in as 64 m cells round the hero and ahead along where they are going, and
// goes again behind them. This decides what to ask for and in what order, puts colliders, anchors and updrafts
// in, and tells the renderer. What a cell holds, and how it is made, is the source's business (the generator).
//
// The promise: the hero never moves in a cell that is not there. Loading far enough ahead keeps it without
// anyone noticing; when a load is too slow all the same, holds() says so and the game stops time.
import { BODY_C, M } from '../metrics';
import type { Vec } from './hook';
import type { CellData, Place } from './place';
import { cellMid, cellsNear, type CellId } from './space';

/** What fills the cells. The generator implements this; nothing else of it is known here. */
export interface CellSource {
  /** false: nothing is in this cell and there is nothing to wait for */
  has(id: CellId): boolean;
  /** Make one cell. It may take its time and may be told to stop. Same id, same data, every time. */
  load(id: CellId, stop: AbortSignal): Promise<CellData>;
}
/** the renderer's half: called as a cell's colliders go in, and as they come out */
export interface CellMeshes { add(id: CellId, data: CellData): void; remove(id: CellId): void }

/** how far ahead (s) the way is sampled, and how finely */
const FINE = 0.25;
/** no body touches anything further off than this (m) before the next tick */
const TOUCH = 2.5;
/** a failed load is tried again after this long (s) */
const RETRY = 0.5;
/** solids put in on one tick, and taken out: about 0.7 ms and 0.4 ms (measured on a fast Mac while others worked). Counted so many at a time */
const SOLIDS = 160, GONE = 250, STEP = 40;
/** the ground he left stays in for so far round (m) while he is in the air */
const LEFT = 24;
/** s on his feet before it counts as standing: a heel on a ledge on the way down does not */
const STANDS = 0.4;

type Cell =
  | { st: 'loading'; stop: AbortController }
  | { st: 'loaded'; data: CellData }
  | { st: 'going'; data: CellData; work: Generator<void> }
  | { st: 'in'; since: number }
  | { st: 'failed'; at: number };

export class CellStream {
  private readonly cells = new Map<CellId, Cell>();
  private n = 0;
  /** seconds the game had to stand still for a cell, and loads that failed: both should read 0 */
  heldFor = 0;
  failures = 0;

  /** `parallel`: loads at once (workers, mostly). `perTick`: cells put in on one tick, unless the hero needs more now. */
  constructor(private place: Place, private source: CellSource, private meshes: CellMeshes | null = null, private parallel = 4, private perTick = 1) {}

  /** every cell worth having now, with the seconds until the hero could be in it */
  wanted(p: Vec, v: Vec): Map<CellId, number> {
    const out = new Map<CellId, number>();
    const want = (id: CellId, eta: number) => { if (eta < (out.get(id) ?? Infinity) && this.source.has(id)) out.set(id, eta); };
    // all round: a hook, a turn, a jump off the other side. Nothing but a fall is faster than a jump's carry
    // for long, so a cell to the side can wait for the ones below.
    for (const id of cellsNear(p.x, p.y, p.z, M.streamNear)) {
      const g = boxGap(id, p);
      if (Math.hypot(g.x, g.y, g.z) <= M.streamNear) want(id, Math.hypot(Math.hypot(g.x, g.z) / M.airCarry, g.y / (g.y < 0 ? M.freefallCap : M.airCarry)));
    }
    // ahead: where they go if they hold on, and what they could steer into on the way. A fall only gets faster.
    const speed = Math.hypot(v.x, v.y, v.z);
    if (speed > 1) {
      const k = v.y < -M.diveStart ? M.topSpeed / speed : 1;
      for (let t = FINE; t <= M.streamAhead; t += FINE) {
        const q = { x: p.x + v.x * k * t, y: p.y + v.y * k * t, z: p.z + v.z * k * t }, r = Math.min(M.cellSize / 2, TOUCH + M.diveDrift * t);
        for (const id of cellsNear(q.x, q.y, q.z, r)) if (boxDistance(id, q) <= r) want(id, t);
      }
    }
    return out;
  }

  /** where he left the ground, while he is off it */
  left: Vec | null = null;
  private stood: Vec | null = null;
  private feet = 0;

  /** Spots that are waited for besides the one it is asked about: nothing round them is called off or let go. Two that are asked about by turns would take each other's cells away for ever */
  readonly also = new Set<Readonly<Vec>>();
  private awaited(id: CellId): boolean { for (const p of this.also) if (boxDistance(id, p) <= M.streamNear) return true; return false; }

  private last: Vec | null = null;
  /** how they really move: someone aboard a train has little speed of their own */
  private going(p: Vec, v: Vec): Vec {
    const l = this.last ?? p, m = { x: (p.x - l.x) / M.tick, y: (p.y - l.y) / M.tick, z: (p.z - l.z) / M.tick };
    this.last = { ...p };
    const moved = Math.hypot(m.x, m.y, m.z);
    return moved > Math.hypot(v.x, v.y, v.z) && moved <= M.topSpeed * 1.5 ? m : v; // (more than that was a teleport)
  }

  /** One tick, before the hero moves: their feet, the speed they have of their own, and whether they stand. While they are off the
   *  ground, or lie dead on it, the place they left stays in until they stand again, there or anywhere: a rope up, or a fall that kills, brings them back to it. */
  tick(p: Vec, own: Vec, him: { grounded: boolean; dead?: boolean } = { grounded: true }): void {
    const off = !him.grounded || !!him.dead; this.n++;
    this.feet = off ? 0 : this.feet + M.tick;
    if (this.feet >= STANDS || !this.stood) { this.stood = { ...p }; this.left = null; } else if (off) this.left ??= this.stood;
    const v = this.going(p, own), want = [...this.wanted(p, v)].sort((a, b) => a[1] - b[1]);
    const ids = new Set(want.map(([id]) => id));

    // out: what nobody wants and is well behind. What was only asked for is called off at once.
    for (const [id, c] of this.cells) {
      if (ids.has(id) || this.awaited(id)) continue;
      if (c.st === 'in' || c.st === 'going') { if (boxDistance(id, p) > M.streamKeep && !(this.left && boxDistance(id, this.left) <= LEFT)) this.drop(id); }
      else { if (c.st === 'loading') c.stop.abort(); this.cells.delete(id); }
    }
    // in: nearest first. Solids cost a moment, so a few a tick, of one cell at a time; but never let the hero wait for that.
    let put = 0, solids = 0;
    for (const [id, eta] of want) {
      let c = this.cells.get(id);
      const now = eta < 2 * FINE;
      if (c?.st === 'loaded' && (now || (put < this.perTick && solids < SOLIDS))) this.cells.set(id, (c = { st: 'going', data: c.data, work: this.place.adding(id, c.data, STEP) }));
      if (c?.st !== 'going') continue;
      let done = false;
      while (!done && (now || solids < SOLIDS)) { done = !!c.work.next().done; solids += STEP; }
      if (done) { this.put(id, c.data); put++; }
    }
    this.place.phys.sweep(GONE);
    // ask: nearest first, so many at once; a farther one is called off when a nearer one has no room
    let room = this.parallel - [...this.cells.values()].filter((c) => c.st === 'loading').length;
    for (const [id, eta] of want) {
      const c = this.cells.get(id);
      if (c && (c.st !== 'failed' || (this.n - c.at) * M.tick < RETRY)) continue;
      if (room <= 0 && !this.callOff(want, eta)) break;
      else if (room > 0) room--;
      this.ask(id);
    }
  }
  /** stop the farthest load, if it is worth much less than one `eta` away */
  private callOff(want: [CellId, number][], eta: number): boolean {
    for (let i = want.length - 1; i >= 0 && want[i][1] > eta + 1; i--) {
      const c = this.cells.get(want[i][0]);
      if (c?.st === 'loading') { c.stop.abort(); this.cells.delete(want[i][0]); return true; }
    }
    return false;
  }
  private ask(id: CellId): void {
    const me: Cell = { st: 'loading', stop: new AbortController() };
    this.cells.set(id, me);
    // (an answer to a question that was called off finds another cell here, or none, and is dropped)
    Promise.resolve().then(() => this.source.load(id, me.stop.signal)).then(
      (data) => { if (this.cells.get(id) === me) this.cells.set(id, { st: 'loaded', data }); },
      () => { if (this.cells.get(id) === me) { this.failures++; this.cells.set(id, { st: 'failed', at: this.n }); } },
    );
  }
  private put(id: CellId, data: CellData): void {
    this.meshes?.add(id, data);
    this.cells.set(id, { st: 'in', since: this.n });
  }
  private drop(id: CellId): void {
    this.place.removeCell(id, true);
    if (this.cells.get(id)?.st === 'in') this.meshes?.remove(id);
    this.cells.delete(id);
  }

  /** solid now: its colliders went in before the last step of the world, so every query sees them */
  ready(id: CellId): boolean {
    const c = this.cells.get(id);
    return !this.source.has(id) || (c?.st === 'in' && c.since < this.n);
  }
  /**
   * Must the game stand still this tick? True while any cell the hero could touch in it is missing: after a
   * teleport, or when the loads fell behind. Ask after tick(); when true, step the world and nothing else.
   */
  holds(p: Vec, v: Vec): boolean {
    const mid = { x: p.x + v.x * M.tick, y: p.y + BODY_C + v.y * M.tick, z: p.z + v.z * M.tick };
    const held = cellsNear(mid.x, mid.y, mid.z, TOUCH).some((id) => !this.ready(id));
    if (held) this.heldFor += M.tick;
    return held;
  }
  /** how many of the cells worth having round someone standing here are in, and how many there are */
  around(p: Vec): [number, number] {
    const want = [...this.wanted(p, { x: 0, y: 0, z: 0 }).keys()];
    return [want.filter((id) => this.cells.get(id)?.st === 'in').length, want.length];
  }
  get loaded(): number { let n = 0; for (const c of this.cells.values()) if (c.st === 'in') n++; return n; }
}

/** the way from a point to a cell's cube, 0 inside it */
function boxGap(id: CellId, p: Vec): Vec {
  const c = cellMid(id), h = M.cellSize / 2, gap = (d: number) => Math.sign(d) * Math.max(0, Math.abs(d) - h);
  return { x: gap(c.x - p.x), y: gap(c.y - p.y), z: gap(c.z - p.z) };
}
function boxDistance(id: CellId, p: Vec): number { const g = boxGap(id, p); return Math.hypot(g.x, g.y, g.z); }
