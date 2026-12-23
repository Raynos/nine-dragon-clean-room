// Feels the routes of a ground out of its colliders, tile by tile. Beforehand for the city (tools/zone/ways.mjs), in tests, and in a
// worker when something has fallen (worker.ts): never on the page's own thread.
import type { Physics } from '../core/physics';
import { CELLS, type CellId } from '../core/space';
import { feel, type Lane } from '../ground/feel';
import { PITCH } from '../ground/flat-nav';
import { M } from '../metrics';
import { gatesOf, type Gates } from './gates';
import { TileNav } from './nav';
import { cutTiles, ORIGIN, type Tile } from './tiles';

/** columns felt round a tile, for its steps off an edge and its corners */
const ROUND = 4;
/** One column of cells, from `lo` to `hi` (cells). Everything solid in it, and within 3 m of it, has to be in `phys`. */
export function bakeColumn(phys: Physics, i: number, k: number, lo = 0, hi = CELLS - 1, lanes: readonly Lane[] = []): Map<CellId, Tile> {
  const s = M.cellSize, e = ROUND * PITCH, x = ORIGIN + i * s, z = ORIGIN + k * s;
  const all = cutTiles(feel(phys, { min: { x: x - e, y: lo * s - 6, z: z - e }, max: { x: x + s - PITCH + e, y: (hi + 1) * s + 3, z: z + s - PITCH + e } }, 'all', [], lanes), i, k);
  for (const id of all.keys()) { const j = Number(id.split(',')[1]); if (j < lo || j > hi) all.delete(id); }
  return all;
}
export interface Baked { tiles: Map<CellId, Tile>; gates: Map<CellId, Gates> }
export function bakeWays(phys: Physics, ids: readonly CellId[]): Baked {
  const tiles = new Map<CellId, Tile>(), gates = new Map<CellId, Gates>(), nav = new TileNav();
  for (const col of new Set(ids.map((id) => { const [i, , k] = id.split(','); return `${i},${k}`; }))) { const [i, k] = col.split(',').map(Number); for (const [id, t] of bakeColumn(phys, i, k)) { tiles.set(id, t); nav.put(id, t); } }
  for (const id of tiles.keys()) gates.set(id, gatesOf(nav, id));
  return { tiles, gates };
}
