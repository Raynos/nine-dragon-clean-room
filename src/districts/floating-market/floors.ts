// The ground of the floating market and what stands on it, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { ground } from './shapes';
import { DECK, type Deck } from './where';

/** The slits of 10 to 45 cm between boats that lie side by side: he walks over them, but the feeling asks for floor all round his feet, and no arrow led on to six of the boats. Only here: nothing
 *  solid is there in the game */
const SLITS: readonly Deck[] = [
  // the canal's four: from the southern quay on to them, and from one row to the other
  [-31.55, -22.75, -85.3, -84.8], [-31.55, -22.75, -83.7, -83.2],
  // from the broad way, past the end of its rope, on to the fish before the hall; and from the ice boat to the one in the corner
  [-17.2, -15.1, -96.6, -95.2], [-.2, .85, -83.4, -81.7],
];
export const floors = (): Solid[] => [...ground().filter((q) => !q.edge), ...SLITS.map(([x0, x1, z0, z1]): Solid => ({ tone: 'floor', x: (x0 + x1) / 2, y: DECK - .05, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: .05, hz: (z1 - z0) / 2 }))];
