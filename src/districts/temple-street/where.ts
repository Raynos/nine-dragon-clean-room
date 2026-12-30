// Where everything in Temple Street lies: measured in the loaded city (d.court), in the hollow's own metres.
//
//   s   along the hollow, from its northern end to the south       q   across it: + is to the gorge, - to the rock       y   0 is the floor
//
// The city's columns stand in two rows, seven each. Between them lies the way, behind them the rock with the burial door.
import type { Vec } from '../../core/hook';

/** the hollow's zero in the city, and how far it is turned (degrees, as `Shape.at` turns) */
export const AT = { x: -119, y: 110, z: 0 } as const, TURN = -31.34;
const a = (TURN * Math.PI) / 180, C = Math.cos(a), S = Math.sin(a);
export const toCity = (q: number, y: number, s: number): Vec => ({ x: AT.x + q * C + s * S, y: AT.y + y, z: AT.z - q * S + s * C });
export const toHollow = ({ x, y, z }: Vec): { q: number; y: number; s: number } => ({ q: (x - AT.x) * C - (z - AT.z) * S, y: y - AT.y, s: (x - AT.x) * S + (z - AT.z) * C });

/** a city column: its middle and how it is turned against the hollow. They are 3.2 m square and 21.6 m high */
export const FRONT: readonly (readonly [q: number, s: number, turn: number])[] = [[-0.23, 3.9, -2.6], [-0.21, 11.53, -5.6], [-0.22, 19.43, -7.9], [-0.23, 27.4, -10.2], [-0.26, 35.54, -12.2], [-0.36, 43.89, -13.6], [-0.45, 52.64, -12.6]];
export const BACK: typeof FRONT = [[-9.72, 3.49, -2.6], [-9.66, 10.61, -5.6], [-9.62, 18.13, -7.9], [-9.57, 25.7, -10.2], [-9.55, 33.53, -12.2], [-9.59, 41.65, -13.6], [-9.72, 50.56, -12.6]];
export const COLUMN = { half: 1.6, high: 21.6 } as const;
/** the ribs' under edge, and the ceiling's */
export const RIB = 21.6, CEILING = 27.6;
/** the burial door, in the rock between the second and the third column at the back */
export const BURIAL = { q: -10.5, s: 14.05, wide: 2.2, high: 2.7 } as const;
/** the small houses under the ceiling, fronts to the way: middle along the hollow, front, half their width, height */
export const HOUSES = [{ s: 7.73, front: -3.5, half: 2, high: 9.6, sign: 'gold-leaf' }, { s: 23.41, front: -3.5, half: 2.18, high: 9.6, sign: 'incense-coils' }, { s: 39.64, front: -3.6, half: 2.37, high: 9.6, sign: 'paper-offerings' }, { s: 48.19, front: -3.7, half: 2.57, high: 9.6, sign: 'coffins' }] as const;
/** dressed from here to here along the hollow */
export const PIECE = [1.8, 53.4] as const;
/** and the ledge north of it, up to the wall stair's landing */
export const LEDGE = [-29.9, 0.2] as const;
/** where the floor ends at the gorge, along the hollow */
export const EDGE = [[-35.2, 3.3], [-29.4, 4.66], [-23.5, 5.7], [-17.6, 6.4], [-11.6, 6.83], [-5.6, 7.05], [-3, 6.9], [12, 6.9], [16, 5.5], [24, 5.1], [28, 4.3], [32, 3.6], [40, 3], [44, 2.3], [48, 1.6], [56, 1.4]] as const;
export const edge = (s: number): number => { const i = Math.max(1, EDGE.findIndex(([z]) => z >= s)), [z0, q0] = EDGE[i - 1]!, [z1, q1] = EDGE[i]!; return q0 + ((q1 - q0) * (s - z0)) / (z1 - z0); };
/** Over to Lady Sung's street (../riverside-street): its terrace lies a metre off the shelf, as high as this. The rail opens there, and a slab lies across */
export const OVER = { south: -25.95, north: -28.65, /** the terrace's edge at both */ far: [6.5, 5.85] } as const;
/** the table with paper gifts, against the gold beater's side: its middle, front to the south */
export const GIFTS = { q: -5, s: 10.8 } as const;
/** The urn for whoever has no wall to put a stick at: bronze, full of ash, between two columns with the gorge behind it */
/* (not before the burial door: whoever is carried there needs the whole way) */ export const URN = { q: -0.2, s: 23.4, r: 0.78 } as const;
