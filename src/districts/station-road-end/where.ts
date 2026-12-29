// The end of the ring road: its measures, in city metres, for its card, its plan and its people. (The card is loaded by every player at the start: nothing heavy here.)
import { lineOf } from '../quarter';

type XZ = readonly [x: number, z: number];
export const Y = 250.12;
/** the road's edge over the gorge, and the shops' fronts on its other side, from the south to the north */
export const RIM: readonly XZ[] = [[216.1, 178], [215.6, 170], [215, 162], [214.1, 154], [213.1, 146], [212.1, 138.4]];
const SHOPS: readonly XZ[] = [[223.7, 178], [223.2, 170], [222.5, 162], [221.6, 154], [220.6, 146], [219.7, 138.4]];
export const rim = lineOf(RIM), shops = lineOf(SHOPS);
/** the head of the public stair: the way between its two walls, z, and how far out it is paved */ export const HEAD = { z0: 173.75, z1: 175.4, x: 212.6 } as const;
/** the paper moons over the road, z */ export const MOONS = [143.4, 150.6, 157.8, 165, 172.2] as const;
/** benches at the rail: he who sits looks over the gorge */ export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[213.6, 142.8, -98], [214.5, 150.4, -97], [215.6, 160.2, -95], [216.2, 167.4, -94]];
/** the noodle stall: x, z, turn */ export const STALL = [219.6, 153.2, -97] as const;

/** In the gaps between the paper moons. Form the crosswalks and cut
 * the existing rail from these same points. */
export const MOON_GATES = [
  { z: 152.94, width: 2.24, level: 0 },
  { z: 161.91, width: 1.96, level: 1 },
] as const;
