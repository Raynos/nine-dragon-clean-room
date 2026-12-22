// One of the page's grounds, its routes felt and packed: what tools/ways.mjs runs.
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { Cells } from '../page/cells';
import type { Ground } from '../page/ground';
import { bakeWays } from './bake';
import { packWays } from './bundle';

export async function bakeGroundWays(ground: Ground): Promise<{ file: Uint8Array<ArrayBuffer>; floors: number; tiles: number; gates: number }> {
  const built = await ground.make(), cells = new Cells(built), phys = await Physics.create(), place = new Place(phys);
  for (const r of built.rooms ?? []) { phys.openRoom(r.id, true); phys.addStatic(r.boxes); } // (as if he were near every room at once)
  for (const id of cells.ids) place.addCell(id, cells.solid(id));
  phys.refreshQueries();
  const b = bakeWays(phys, cells.ids);
  return { file: packWays(b), floors: [...b.tiles.values()].reduce((n, t) => n + t.cm.length, 0), tiles: b.tiles.size, gates: [...b.gates.values()].reduce((n, g) => n + g.out.length, 0) };
}
