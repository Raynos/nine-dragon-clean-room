// What of the Kite Roofs is in the way of whoever walks there, for the floors that are felt ahead of time (src/zone/city/bake.ts): boards from roof to
// roof, lofts, tanks, the maker's bench, the gang's table.
import type { Solid } from '../../core/place';
import { laneAlong } from '../../ground/feel';
import { ridgeSolids, ropes, SPAN } from './ridge';
import { riggersSolids } from './riggers';
import { solidsOf, upperRopes } from './solid';
import { bodies } from './things';

export const floors = (): Solid[] => [...solidsOf(), ...bodies(), ...ridgeSolids(), ...riggersSolids(), /* (solid as well: without them the arrow led past the footbridge's mouth and in through its rope) */ ...ropes(), ...upperRopes()];
/** between its ropes there is room for the middle of him on 0.7 m, askew to the grid */
export const lanes = SPAN.slice(1).flatMap((b, i) => { const a = SPAN[i]!; return laneAlong([a.x, a.y, a.z], [b.x, b.y, b.z]); });
