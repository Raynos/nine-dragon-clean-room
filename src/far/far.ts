// The city beyond the cells that are in: a plain joined mesh for each far cell, nothing solid, and only of those that can be seen
// from where the camera is (seen.ts). A far cell gives way in the same tick to the real one, and comes back when that goes.
//
// Cost: one draw for each cell on the list that is in view, or for several side by side (src/draw/whole.ts), and no shadow. Making a cell's mesh takes about 0.1 ms, two a frame.
import type { Vec } from '../core/hook';
import type { BoxCol } from '../core/physics';
import { cellMid, type CellId } from '../core/space';
import { M } from '../metrics';
import { cellIndex, placeOf, type Seen } from './seen';

export interface FarMeshes<T> { add(id: CellId, mesh: T): void; remove(id: CellId): void; show(id: CellId, on: boolean): void }
export interface FarSource<T> { ids: readonly CellId[]; make(id: CellId): T; /** every cell is made once, in the order of `ids`, also those nobody sees yet, and none is given up (src/draw/whole.ts) */ all?: boolean }

/** made in one frame, and how many are kept that nobody sees now */
const MAKE = 2, SPARE = 96;
/** what is thinner than this both ways (half, m) is not drawn from afar: a rail is two pixels wide at 112 m, where the first far cell can be */
const THIN = 0.12;
/** The same on a phone: a post of 60 cm is three pixels wide there at 112 m. 69 MB of shapes become 51 (counted over the whole city, 25 December 2026) */ export const THIN_PHONE = 0.3;
/* (nor a piece of a block with rooms in it: the whole block is) */
export const showsFar = (b: BoxCol & { near?: true }, thin = THIN): boolean => !b.near && !b.since && b.hx + b.hy + b.hz - Math.max(b.hx, b.hy, b.hz) - Math.min(b.hx, b.hy, b.hz) >= thin;

export class FarView<T> {
  private readonly made = new Map<CellId, { on: boolean; used: number }>();
  private readonly near = new Set<CellId>();
  private readonly dirty = new Set<CellId>();
  private readonly holes: { min: Vec; max: Vec }[] = [];
  private place = -1;
  private want: CellId[] = [];
  private wanted = new Set<CellId>();
  private n = 0;
  /** without a list everything counts as seen */
  constructor(private readonly source: FarSource<T>, private readonly out: FarMeshes<T>, private readonly seen: Seen | null = null) {}

  /** once a frame: where the camera is */
  look(eye: Vec): void {
    this.n++; const p = placeOf(eye); if (p !== this.place) { this.place = p; this.list(eye); }
    let left = MAKE; const { all, ids } = this.source;
    if (all) {
      // The joined mesh reserves its slots in file order. Fill holes first.
      if (this.made.size < ids.length) for (const id of ids) if (!this.made.has(id)) {
        this.fill(id);
        if (!--left) return;
      }
      // The old skyline can stay until each new piece has reached the
      // renderer. Give the nearest visible replacements the first turn.
      if (this.dirty.size) {
        for (const id of this.want) if (this.dirty.has(id) && !this.near.has(id)) {
          this.fill(id);
          if (!--left || !this.dirty.size) return;
        }
        for (const id of this.dirty) { this.fill(id); if (!--left) return; }
      }
      return;
    }
    for (const id of this.want) if (!this.made.has(id) && !this.near.has(id)) { this.out.add(id, this.source.make(id)); this.made.set(id, { on: true, used: this.n }); if (!--left) break; }
    if (this.made.size > this.wanted.size + SPARE) { let old: CellId | null = null, used = Infinity; for (const [id, m] of this.made) if (!this.wanted.has(id) && m.used < used) { old = id; used = m.used; } if (old) { this.out.remove(old); this.made.delete(old); } }
  }
  private fill(id: CellId): void {
    this.out.add(id, this.source.make(id));
    this.made.set(id, { on: true, used: this.n }); this.set(id);
    this.dirty.delete(id);
  }
  private list(eye: Vec): void {
    const { seen, source, place } = this, any = !seen || !seen.count(place), away = (id: CellId): number => { const c = cellMid(id); return Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z); };
    // (a place with nothing on its list is inside a wall, where no camera should be: then rather too much than nothing)
    this.want = source.ids.filter((id) => any || seen.has(place, cellIndex(id)) || this.opened(eye, id)).map((id) => [away(id), id] as const).sort((a, b) => a[0] - b[0]).map(([, id]) => id);
    this.wanted = new Set(this.want); for (const id of this.made.keys()) this.set(id);
  }
  private set(id: CellId): void { const m = this.made.get(id); if (!m) return; const on = this.wanted.has(id) && !this.near.has(id); if (on) m.used = this.n; if (m.on !== on) { m.on = on; this.out.show(id, on); } }

  /** the real cell has come in, or gone */
  isNear(id: CellId, near: boolean): void { if (near) this.near.add(id); else this.near.delete(id); this.set(id); }
  /** Something large is gone, and what stood behind it shows now: the list knows nothing of that, so every cell on a line through the gap counts as seen */
  gap(min: Vec, max: Vec): void { this.holes.push({ min, max }); this.place = -1; }
  /** Keep the previous mesh during a change of detail. A demolition
   * must still remove the building immediately. */
  again(id: CellId, keep = false): void {
    if (keep && this.source.all && this.made.has(id)) { this.dirty.add(id); return; }
    this.dirty.delete(id);
    if (this.made.delete(id)) this.out.remove(id);
  }
  private opened(e: Vec, id: CellId): boolean {
    if (!this.holes.length) return false; const c = cellMid(id), h = M.cellSize / 2;
    // the line from the eye to the cell's middle, against the gap grown by as much of the cell as shows there
    return this.holes.some(({ min, max }) => {
      let t0 = 0, t1 = 1; for (const a of ['x', 'y', 'z'] as const) { const d = c[a] - e[a], lo = min[a] - h, hi = max[a] + h; if (Math.abs(d) < 1e-6) { if (e[a] < lo || e[a] > hi) return false; continue; } const u = (lo - e[a]) / d, v = (hi - e[a]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
      return t0 <= t1;
    });
  }
  /** for tests and the page's corner */
  get counts(): { wanted: number; shown: number; made: number; missing: number } { let shown = 0, missing = this.dirty.size; for (const m of this.made.values()) if (m.on) shown++; const { all, ids } = this.source; for (const id of all ? ids : this.want) if ((all || !this.near.has(id)) && !this.made.has(id)) missing++; return { wanted: this.want.length, shown, made: this.made.size, missing }; }
}
