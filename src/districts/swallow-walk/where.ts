// The swallow walk's measures, in city metres: what its card, its plan and what is built in it all need. (The card is loaded by every player at the start: nothing heavy here.)
import { lineOf } from '../quarter';

type XZ = readonly [x: number, z: number];
/** a hair over the city's own platforms */ export const Y = 192.05;
/** Its edge over the gorge and the shops' fronts on its other side, from the south to the north, in two parts: from the terrace of the east stairs to the truss bridge, and from there to Red Door */
export const SOUTH = { rim: [[191.6, 169.9], [193.3, 164], [193.7, 156], [192, 149.5], [189.4, 143.6]], shops: [[200.4, 169.9], [201, 162], [200.9, 156], [199.9, 149], [199, 143.6]] } as const satisfies Record<string, readonly XZ[]>;
export const NORTH = { rim: [[189.4, 123.6], [187.6, 116], [184.8, 109], [181, 102], [178.2, 96], [177.4, 90], [178, 84], [179.6, 79], [181.1, 75], [181.2, 73.5], [185.4, 69.6]], shops: [[195, 123.6], [194.2, 116], [192, 109], [189, 103], [187, 99], [184.2, 93], [184.4, 88], [186, 82], [187.6, 76], [185.7, 69.6]] } as const satisfies Record<string, readonly XZ[]>;
const rims = [lineOf(SOUTH.rim), lineOf(NORTH.rim)] as const, fronts = [lineOf(SOUTH.shops), lineOf(NORTH.shops)] as const;
export const rim = (z: number): number => rims[z > 133 ? 0 : 1](z), shops = (z: number): number => fronts[z > 133 ? 0 : 1](z);
/** The steps over the city's truss bridge, for a pylon stands in the way: from side to side, the southern foot, both ends of the landing, the northern foot, and how high the landing lies */
export const OVER = { x0: 189.4, x1: 193, foot: 143.6, a: 137.2, b: 130, end: 123.6, y: 196.06 } as const;
/** the terrace of the east stairs, in the south, and Red Door's gate in the north */ export const START = { x: 194.2, z: 169.6, facing: 0.067 } as const, GATE = { x: 183.44, z: 71.41, facing: .747 - Math.PI } as const;
/** benches at the rail: he who sits looks over the gorge */ export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[194.2, 160.4, -90], [193.4, 152.2, -78], [186.6, 111.4, -68], [180.5, 99, -65]];
/** the tea counter: x, z, turn */ export const TEA = [191.2, 111.4, -72] as const;
/** the middle of the way at a z, for the flock over it */ export const middle = (z: number): number => (z < 143.6 && z > 123.6 ? (OVER.x0 + OVER.x1) / 2 : (rim(z) + shops(z)) / 2);
