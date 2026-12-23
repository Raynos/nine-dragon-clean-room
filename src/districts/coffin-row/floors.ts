// What lies on the city's floors here for good and joins them, and what stands on them: the boards over the joints of both roads, and Chow's hall with its doorway and
// bunks. Whoever feels the enemies' floors (src/zone/city/bake.ts) needs them too.
import type { Solid } from '../../core/place';
import { doorwaySolids, hallSolids } from './hall';
import { boardSolids } from './roads';

export const floors = (): Solid[] => [...boardSolids(), ...doorwaySolids(), ...hallSolids()];
