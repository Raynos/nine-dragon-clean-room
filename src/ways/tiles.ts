// Walking routes in tiles, one for each 64 m cell of the city (core/space.ts). A tile is made when the game is built (bake.ts)
// and shipped as a file; the page only reads it. Everything is on one half-metre lattice, so neighbours need no seams.
//
// Size: 4 bytes a floor and 16 KB a tile on the page while nobody searches in it, and 16 bytes a floor more once somebody has.
import type { FlatData } from '../ground/flat-nav';
import { PITCH, sides } from '../ground/flat-nav';
import { M } from '../metrics';
import { CELLS, type CellId } from '../core/space';

/** columns along one side of a tile */
export const SIDE = M.cellSize / PITCH;
export const COLS = SIDE * SIDE;
/** where the lattice begins, in x and in z */
export const ORIGIN = -(CELLS * M.cellSize) / 2;
/** a piece of ground smaller than this many floors, with no way on, is not kept: the top of a post */
const LEAST = 8;

export interface Tile {
  /** where each column's floors begin, COLS + 1 of them; a column is z * SIDE + x */
  first: Uint32Array;
  /** height of each floor in cm over the cell's foot, highest first in a column */
  cm: Uint16Array;
  /** which piece of ground it belongs to: floors joined by walking inside this tile */
  piece: Uint16Array;
  pieces: number;
  /** steps off an edge, three numbers each: the floor left, the column landed in (whole lattice, x + z * LINE), and that floor's height in cm over 0 */
  drops: Uint32Array;
}
export const LINE = CELLS * SIDE;
/** "NDWT": all numbers as they are; so are the files from before 24 December. "NDW2": the same numbers, laid out so that gzip finds more to leave out (packTile) */
const PLAIN = 0x4e445754, MAGIC = 0x4e445732;

/** Whole numbers, each as its difference from the one before, the first bytes of all of them together, then all second ones and so on */
export function packed(a: ArrayLike<number>, wide: 2 | 4): Uint8Array { const n = a.length, out = new Uint8Array(n * wide); for (let i = 0, was = 0; i < n; i++) { const d = (a[i]! - was) | 0, z = (d << 1) ^ (d >> 31); was = a[i]!; for (let b = 0; b < wide; b++) out[b * n + i] = z >>> (8 * b); } return out; }
export function spread(b: Uint8Array, at: number, n: number): Int32Array { const out = new Int32Array(n); for (let i = 0, was = 0; i < n; i++) { const z = b[at + i]! | b[at + n + i]! << 8 | b[at + 2 * n + i]! << 16 | b[at + 3 * n + i]! << 24; out[i] = was = (was + ((z >>> 1) ^ -(z & 1))) | 0; } return out; }

/** which piece a floor is probably in: that of the floor nearest to it in height in the column before it or the one above. Else that of the floor over it */
const guess = (first: Uint32Array, cm: Uint16Array, piece: Uint16Array, c: number, i: number): number => {
  let best = 1e9, is = i ? piece[i - 1]! : 0; const h = cm[i]!;
  if (c % SIDE) for (let j = first[c - 1]!; j < first[c]!; j++) { const d = Math.abs(cm[j]! - h); if (d < best) { best = d; is = piece[j]!; } }
  if (c >= SIDE) for (let j = first[c - SIDE]!, to = first[c - SIDE + 1]!; j < to; j++) { const d = Math.abs(cm[j]! - h); if (d < best) { best = d; is = piece[j]!; } }
  return is;
};
/** the drops lie in three rows: all floors left, all columns, all heights */
const turned = (d: ArrayLike<number>, by: number): Uint32Array => { const n = d.length / by, out = new Uint32Array(d.length); for (let i = 0; i < d.length; i++) out[i] = d[(i % n) * by + Math.floor(i / n)]!; return out; };

/** its number of floors, pieces and drops; how many floors in each column; the heights; how far each floor's piece is from the guess; the drops */
export function packTile(t: Tile): ArrayBuffer {
  const n = t.cm.length, out = new Uint8Array(16 + COLS + n * 4 + t.drops.length * 4), at = 16 + COLS;
  new Uint32Array(out.buffer, 0, 4).set([MAGIC, n, t.pieces, t.drops.length]);
  for (let c = 0; c < COLS; c++) { const k = t.first[c + 1] - t.first[c]; if (k > 255) throw new Error('more than 255 floors in a column'); out[16 + c] = k; }
  out.set(new Uint8Array(new Uint16Array(t.cm).buffer), at);
  for (let c = 0; c < COLS; c++) for (let i = t.first[c]!; i < t.first[c + 1]!; i++) { const d = t.piece[i]! - guess(t.first, t.cm, t.piece, c, i), z = (d << 1) ^ (d >> 31); out[at + n * 2 + i] = z; out[at + n * 3 + i] = z >> 8; }
  out.set(packed(turned(t.drops, 3), 4), at + n * 4); return out.buffer;
}
export function unpackTile(b: ArrayBuffer): Tile {
  const [magic, n, pieces, nd] = new Uint32Array(b, 0, 4), pad = (v: number): number => (v + 3) & ~3, at = 16 + COLS;
  if (magic !== MAGIC && magic !== PLAIN) throw new Error('not a routes tile');
  const count = new Uint8Array(b, 16, COLS), first = new Uint32Array(COLS + 1), cm = new Uint16Array(b, at, n);
  for (let c = 0; c < COLS; c++) first[c + 1] = first[c] + count[c];
  if (magic === PLAIN) return { first, pieces, cm, piece: new Uint16Array(b, at + pad(n * 2), n), drops: new Uint32Array(b, at + pad(n * 2) * 2, nd) };
  const all = new Uint8Array(b), piece = new Uint16Array(n), drops = spread(all, at + n * 4, nd);
  for (let c = 0; c < COLS; c++) for (let i = first[c]!; i < first[c + 1]!; i++) { const z = all[at + n * 2 + i]! | all[at + n * 3 + i]! << 8; piece[i] = guess(first, cm, piece, c, i) + ((z >>> 1) ^ -(z & 1)); }
  return { first, pieces, cm: cm.slice(), piece, drops: nd ? turned(drops, nd / 3) : new Uint32Array(0) };
}

/** Floors felt over one column of cells and a margin round it, cut into that column's tiles. `i`, `k`: the cells' x and z. */
export function cutTiles(d: FlatData, i: number, k: number): Map<CellId, Tile> {
  const I0 = Math.round((d.min.x - ORIGIN) / PITCH), K0 = Math.round((d.min.z - ORIGIN) / PITCH), out = new Map<CellId, Tile>(), s = M.cellSize;
  if (Math.abs(ORIGIN + I0 * PITCH - d.min.x) > 1e-6 || Math.abs(ORIGIN + K0 * PITCH - d.min.z) > 1e-6) throw new Error('felt off the lattice');
  const col = new Uint32Array(d.y.length); for (let c = 0; c < d.nx * d.nz; c++) col.fill(c, d.first[c], d.first[c + 1]);
  const side = sides(d, col), level = (n: number): number => Math.min(CELLS - 1, Math.floor(Math.round(d.y[n] * 100) / (s * 100)));
  // which column of the tile a floor is in; -1: in the margin, or under the lowest cell (what a district sets in may reach below 0 m)
  const own = (n: number): number => { if (level(n) < 0) return -1; const x = I0 + (col[n] % d.nx) - i * SIDE, z = K0 + Math.floor(col[n] / d.nx) - k * SIDE; return x < 0 || z < 0 || x >= SIDE || z >= SIDE ? -1 : z * SIDE + x; };
  const dropsOf = new Map<number, number[]>(); for (let a = 0; a < d.drops.length; a += 2) { const l = dropsOf.get(d.drops[a]); if (l) l.push(d.drops[a + 1]); else dropsOf.set(d.drops[a], [d.drops[a + 1]]); }
  const piece = new Int32Array(d.y.length).fill(-1), mine: number[][] = Array.from({ length: CELLS }, () => []);
  for (let n = 0; n < d.y.length; n++) if (own(n) >= 0) mine[level(n)].push(n);
  for (let j = 0; j < CELLS; j++) {
    let pieces = 0; const kept: number[] = [];
    for (const start of mine[j]) {
      if (piece[start] >= 0) continue;
      const queue = [start]; let on = false; piece[start] = pieces;
      for (const n of queue) {
        if (dropsOf.has(n)) on = true;
        for (let e = 0; e < 8; e++) { const t = side[n * 8 + e]; if (t < 0) continue; if (own(t) < 0 || level(t) !== j) { on = true; continue; } if (piece[t] < 0) { piece[t] = pieces; queue.push(t); } }
      }
      if (queue.length < LEAST && !on) for (const n of queue) piece[n] = 1e9; else { pieces++; kept.push(...queue); }
    }
    if (!kept.length) continue;
    if (pieces > 65535) throw new Error('too many pieces of ground in one tile');
    const byCol: number[][] = Array.from({ length: COLS }, () => []); for (const n of mine[j]) if (piece[n] < 1e9) byCol[own(n)].push(n);
    const first = new Uint32Array(COLS + 1), order: number[] = []; for (let c = 0; c < COLS; c++) { order.push(...byCol[c]); first[c + 1] = order.length; }
    const drops: number[] = []; order.forEach((n, at) => { for (const t of dropsOf.get(n) ?? []) drops.push(at, I0 + (col[t] % d.nx) + (K0 + Math.floor(col[t] / d.nx)) * LINE, Math.round(d.y[t] * 100)); });
    out.set(`${i},${j},${k}`, { first, pieces, cm: Uint16Array.from(order, (n) => Math.round(d.y[n] * 100) - j * s * 100), piece: Uint16Array.from(order, (n) => piece[n]), drops: Uint32Array.from(drops) });
  }
  return out;
}
