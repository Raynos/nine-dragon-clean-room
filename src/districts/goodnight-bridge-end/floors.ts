// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs).
import type { Solid } from '../../core/place';
import { wallSolids } from '../station-road/walls';
import { solidsOf, WALLS } from './plan';
import { LOW } from './where';

export const floors = (): Solid[] => [...solidsOf().filter((b) => !b.edge), ...wallSolids(WALLS).map((q) => ({ ...q, y: q.y + LOW - 250.1 }))];
