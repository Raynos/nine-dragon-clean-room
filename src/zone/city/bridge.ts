// The long bridge from the start square to the west: somebody is in trouble on it now and then, so that the 170 m over it are no empty walk.
import { passer, type TroubleAt } from '../open/trouble';

const man = passer(1407, [0.13, 0.09, 0.05], 51), thief = passer(1412, [0.06, 0.08, 0.09], 22);
/** along it: metres from its eastern end (x -40) to the west. A stall narrows it from 96 to 106 */
export const BRIDGE: TroubleAt = { from: { x: -40, z: 141.6, yaw: -Math.PI / 2 }, spots: [60, 80, 122], ends: [6, 146], floor: () => 250.06, half: 3.3, man, thief };
