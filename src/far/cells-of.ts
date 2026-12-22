// Which cell a solid belongs to: a turned box goes whole to one cell, so where a ray hits it does not say.
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Physics } from '../core/physics';
import { cellIndex } from './seen';

/** for all that is in `phys` now; -1 for what is in no cell */
export function loadedIndex(phys: Physics): (c: RAPIER.Collider) => number {
  const by = new Map<number, number>(); for (const id of phys.loadedCells()) for (const h of phys.bodiesOf(id)) by.set(h, cellIndex(id));
  return (c) => by.get(c.parent()?.handle ?? -1) ?? -1;
}
