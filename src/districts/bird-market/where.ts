// The bird market's measures, in city metres: what its card, its plan and its cages all need. (The card is loaded by every player at the start: nothing heavy here.)
import { lineOf } from '../quarter';

type XZ = readonly [x: number, z: number];
/** a hair over the city's own roof */ export const Y = 124.03;
/** the ledge over the arcade: its floor, its underside, and its edge over the way, from the south to the north */ export const LEDGE = { y: 131.45, under: 130.8, edge: [[200.1, 247.4], [199.55, 239], [199.15, 230.7], [198.9, 222.4], [198.6, 213.8], [198.45, 205.5], [198.15, 197.2], [197.85, 188.9]] as readonly XZ[] } as const;
export const over = lineOf(LEDGE.edge);
/** the roof's edge over the gorge, from the south to the north, a foot inside where it ends */
export const RIM: readonly XZ[] = [[190.8, 247.8], [190.4, 239.5], [190.03, 231], [189.8, 222.4], [189.63, 214.1], [189.4, 205.8], [189.12, 197.5], [188.76, 189.5]];
export const rim = lineOf(RIM);
/** the shops' fronts in the arcade, before the feet of the ledge's struts */
const SHOPS: readonly XZ[] = [[204.1, 247.3], [203.75, 239], [203.35, 230.7], [203, 222.4], [202.8, 213.8], [202.65, 205.5], [202.35, 197.2], [202, 188.9]];
export const shops = lineOf(SHOPS);
/** the bridge from the public stair's landing in the north */ export const BRIDGE = { x0: 188.35, x1: 196.6, z0: 183.75, z1: 189.5 } as const;
/** The stair up to the ledge: its outer and its inner side, two flights with a landing between, from its foot to its head */
export const STAIR = { x0: 196.95, x1: 198.7, foot: 236.6, low: 231.2, high: 229.9, head: 224.5, end: 222.7 } as const;
/** the bars of the singing contest, where the best birds hang: from z to z, and the height of the hooks */
export const CONTEST = { x: [193.9, 196.4], z0: 207.4, z1: 216.6, up: 2.25 } as const;
/** at the rail: he who sits looks over the gorge */
export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[190.1, 194.4, -90], [190.35, 203.2, -90], [190.55, 211.8, -90], [190.7, 219.6, -90], [191, 228.6, -90], [201.6, 219.4, -90]];
/** the tea counter in the arcade: x, z, turn */ export const TEA = [201.4, 200.6, -90] as const;
