// One share of the places of a test ground, looked round from: what tools/seen.mjs runs in each of its processes.
import { Physics, type BoxCol } from '../core/physics';
import type { CellId } from '../core/space';
import { Cells } from '../page/cells';
import type { Ground } from '../page/ground';
import { bakeSeen } from './bake';
import { PLACES, Seen } from './seen';

export async function bakeGroundSeen(ground: Ground, part: number, of: number): Promise<Uint8Array> {
  const cells = new Cells(await ground.make()), phys = await Physics.create(), all = Seen.empty(); for (const id of cells.ids) phys.addCell(id, cells.solid(id)); phys.refreshQueries();
  // (every so many-th slice, so that the busy middle of a city is shared out)
  const boxes = cells.ids.map((id): [CellId, readonly BoxCol[]] => [id, cells.solid(id).boxes]);
  for (let s = part; s < PLACES * PLACES; s += of) { const one = bakeSeen(phys, boxes, { from: s * PLACES, to: (s + 1) * PLACES }).bits; for (let i = 0; i < one.length; i++) all.bits[i] |= one[i]; }
  return all.bits;
}
