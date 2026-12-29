// What lies on the city's floors here for good and joins them, and what stands on them: the boards over the joints of both roads, and Chow's hall with its doorway and
// bunks. Whoever feels the enemies' floors (src/zone/city/bake.ts) needs them too.
import type { Solid } from '../../core/place';
import { laneAlong } from '../../ground/feel';
import { doorwaySolids, hallSolids } from './hall';
import { boardSolids } from './roads';

export const floors = (): Solid[] => [...boardSolids(), ...doorwaySolids(), ...hallSolids()];

// The lower road turns between the noodle counter and the rail. The half-metre
// sample at (−88, −77.5) clips the corner. Feel across the board on the diagonal
// walked in both directions, about 11 cm farther south at that sample.
export const lanes = laneAlong([-87, 150, -78], [-88.5, 150, -77]);
