// Which cells can be seen from where: made when the game is built (bake.ts), one bit a cell for every place. A place is a cube of
// 32 m of air, and a cell is on its list when it shows from anywhere in it. 64 bytes a place, 262 KB for the whole city.
import type { Vec } from '../core/hook';
import { CELLS, type CellId } from '../core/space';
import { M } from '../metrics';

export const PLACE = 32, PLACES = CELLS * M.cellSize / PLACE, BYTES = CELLS ** 3 / 8, HALF = CELLS * M.cellSize / 2;
const on = (v: number): number => Math.max(0, Math.min(PLACES - 1, Math.floor(v / PLACE)));
export const placeOf = (p: Vec): number => (on(p.x + HALF) * PLACES + on(p.y)) * PLACES + on(p.z + HALF);
export const cellIndex = (id: CellId): number => { const [i, j, k] = id.split(',').map(Number); return (i * CELLS + j) * CELLS + k; };

export class Seen {
  constructor(readonly bits: Uint8Array) { if (bits.length !== PLACES ** 3 * BYTES) throw new Error('this list of what is seen is not of this city'); }
  static empty(): Seen { return new Seen(new Uint8Array(PLACES ** 3 * BYTES)); }
  has(place: number, cell: number): boolean { return (this.bits[place * BYTES + (cell >> 3)] & (1 << (cell & 7))) !== 0; }
  mark(place: number, cell: number): void { this.bits[place * BYTES + (cell >> 3)] |= 1 << (cell & 7); }
  /** how many cells show from a place. 0: a place all in rock, or one nobody has looked from */
  count(place: number): number { let n = 0; for (let b = place * BYTES; b < (place + 1) * BYTES; b++) for (let v = this.bits[b]; v; v &= v - 1) n++; return n; }
}
