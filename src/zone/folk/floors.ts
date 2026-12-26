// The walking floors of the whole city as one net (src/zone/city/ways): for the tool that finds places for people on them (bake.ts). Never on the page: it is the whole city at once.
import type { CellId } from '../../core/space';
import type { Ways } from '../../ways/bundle';
import { M } from '../../metrics';
import { LINE, ORIGIN, SIDE } from '../../ways/tiles';
import { DIRS, PITCH, STEP } from '../../ground/flat-nav';

export class Floors {
  /** where each column's floors begin, LINE x LINE columns and one more */ readonly first = new Uint32Array(LINE * LINE + 1);
  /** height of each floor (m) and its column */ readonly y: Float32Array; readonly col: Uint32Array;
  /** m to the next place where the floor ends, by the grid (4 at most) */ readonly clear: Float32Array;
  /** which piece of ground that hangs together it belongs to, and how large that is (m2) */ readonly piece: Int32Array; readonly wide: number[] = [];
  constructor(ways: Ways) {
    const tiles = ways.ids.map((id: CellId) => { const [i, j, k] = id.split(',').map(Number) as [number, number, number]; return { i, j, k, t: ways.tile(id)! }; }), { first } = this;
    const own = (i: number, k: number, c: number): number => i * SIDE + (c % SIDE) + (k * SIDE + Math.floor(c / SIDE)) * LINE;
    for (const { i, k, t } of tiles) for (let c = 0; c < SIDE * SIDE; c++) first[own(i, k, c) + 1]! += t.first[c + 1]! - t.first[c]!;
    for (let c = 0; c < LINE * LINE; c++) first[c + 1]! += first[c]!;
    const n = first[LINE * LINE]!, y = this.y = new Float32Array(n), col = this.col = new Uint32Array(n), at = first.slice();
    for (const { i, j, k, t } of tiles) for (let c = 0; c < SIDE * SIDE; c++) for (let f = t.first[c]!; f < t.first[c + 1]!; f++) { const g = own(i, k, c), o = at[g]!++; y[o] = j * M.cellSize + t.cm[f]! / 100; col[o] = g; }
    // how far from an edge: from all edges inwards, straight steps before slanting ones
    const clear = this.clear = new Float32Array(n).fill(4); let ring: number[] = []; for (let f = 0; f < n; f++) for (let e = 0; e < 4; e++) if (this.next(f, e) < 0) { clear[f] = PITCH / 2; ring.push(f); break; }
    while (ring.length) { const more: number[] = []; for (const f of ring) for (let e = 0; e < 8; e++) { const g = this.next(f, e), d = clear[f]! + (e < 4 ? PITCH : PITCH * Math.SQRT2); if (g >= 0 && d < clear[g]! - 1e-4) { clear[g] = d; more.push(g); } } ring = more; }
    const piece = this.piece = new Int32Array(n).fill(-1); for (let s = 0; s < n; s++) { if (piece[s]! >= 0) continue; const id = this.wide.length, all = [s]; piece[s] = id; for (const f of all) for (let e = 0; e < 4; e++) { const g = this.next(f, e); if (g >= 0 && piece[g]! < 0) { piece[g] = id; all.push(g); } } this.wide.push(all.length * PITCH * PITCH); }
  }
  /** the floor one step on that way (DIRS), or -1 */
  next(f: number, e: number): number {
    const c = this.col[f]!, x = (c % LINE) + DIRS[e]![0], z = Math.floor(c / LINE) + DIRS[e]![1]; if (x < 0 || z < 0 || x >= LINE || z >= LINE) return -1;
    const g = z * LINE + x, h = this.y[f]!; for (let k = this.first[g]!; k < this.first[g + 1]!; k++) if (Math.abs(this.y[k]! - h) <= STEP) return k; return -1;
  }
  at(f: number): { x: number; y: number; z: number } { const c = this.col[f]!; return { x: ORIGIN + (c % LINE) * PITCH, y: this.y[f]!, z: ORIGIN + Math.floor(c / LINE) * PITCH }; }
  /** the floor under a point, no farther up or down than `off` (m), or -1 */
  under(p: { x: number; y: number; z: number }, off = 1): number { const x = Math.round((p.x - ORIGIN) / PITCH), z = Math.round((p.z - ORIGIN) / PITCH); if (x < 0 || z < 0 || x >= LINE || z >= LINE) return -1; const g = z * LINE + x; let best = -1, least = off; for (let k = this.first[g]!; k < this.first[g + 1]!; k++) { const d = Math.abs(this.y[k]! - p.y); if (d < least) { least = d; best = k; } } return best; }
}
