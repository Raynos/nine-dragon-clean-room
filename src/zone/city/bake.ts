// The walking floors of the city's open parts, felt out of its colliders once and packed (tools/zone/ways.mjs): what enemies find their
// way by. Only the parts that are open: the whole city would be many times what a file in the repo may weigh.
import places from '../../../pages/city/places.json';
import { Physics } from '../../core/physics';
import { Place } from '../../core/place';
import type { CellId } from '../../core/space';
import { Cells } from '../../page/cells';
import { builtCity, type Packed } from '../../page/city-file';
import { bakeColumn } from '../../ways/bake';
import { packWays } from '../../ways/bundle';
import { gatesOf, type Gates } from '../../ways/gates';
import { TileNav } from '../../ways/nav';
import type { Tile } from '../../ways/tiles';

/** columns of cells that are open, each from its lowest cell to its highest (64 m each, numbered as in core/space.ts) */
export const OPEN: readonly { i: number; k: number; lo: number; hi: number }[] = [
  // the start square and the market halls under it
  { i: 3, k: 5, lo: 3, hi: 3 }, { i: 4, k: 5, lo: 3, hi: 3 }, { i: 3, k: 6, lo: 3, hi: 3 }, { i: 4, k: 6, lo: 3, hi: 3 },
];

export async function bakeCityWays(file: Packed, open = OPEN): Promise<{ file: Uint8Array<ArrayBuffer>; tiles: number; floors: number; gates: number }> {
  const cells = new Cells(builtCity(file, places)), phys = await Physics.create(), place = new Place(phys), tiles = new Map<CellId, Tile>(), gates = new Map<CellId, Gates>(), nav = new TileNav();
  // (what stands within 3 m of a column counts, so the cells round it are in as well)
  const round = new Set<CellId>(); for (const { i, k, lo, hi } of open) for (let a = i - 1; a <= i + 1; a++) for (let c = k - 1; c <= k + 1; c++) for (let j = lo - 1; j <= hi + 1; j++) round.add(`${a},${j},${c}`);
  for (const id of round) if (cells.has(id)) place.addCell(id, cells.solid(id));
  phys.refreshQueries();
  for (const { i, k, lo, hi } of open) for (const [id, t] of bakeColumn(phys, i, k, lo, hi)) { tiles.set(id, t); nav.put(id, t); }
  for (const id of tiles.keys()) gates.set(id, gatesOf(nav, id));
  return { file: packWays({ tiles, gates }), tiles: tiles.size, floors: [...tiles.values()].reduce((n, t) => n + t.cm.length, 0), gates: [...gates.values()].reduce((n, g) => n + g.out.length, 0) };
}
