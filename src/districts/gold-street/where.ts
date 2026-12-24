// Where the gold street is and what leads to it, for its own files and for its neighbours. City metres.
import { lineOf } from '../quarter';

/** the north road's rock, the head of the public stair, and the paving of the street a finger over the city's own */ export const LOW = 250, HEAD = 325, Y = 325.13;
/** the tall restaurants on the west side, and the shops before the lip on the east side: x, z, from the south to the north */
export const WEST: readonly (readonly [x: number, z: number])[] = [[-155, -112], [-154.1, -119], [-153.9, -131], [-153.3, -136], [-153.3, -191.3]];
export const EAST: readonly (readonly [x: number, z: number])[] = [[-148.2, -112], [-147.6, -120], [-147.2, -128], [-146.9, -136], [-146.35, -150], [-146.4, -191.3]];
export const west = lineOf(WEST), east = lineOf(EAST), middle = (z: number): number => (west(z) + east(z)) / 2;
/** the dressed part of it, from the south to the north */ export const SOUTH = -112.6, NORTH = -191.2;
/** the alley between two restaurants to the yards under the wooden houses */ export const ALLEY = { x0: -166, x1: -154, z0: -119.3, z1: -117.6 } as const;
/** west of the north road, and into the yards */ export const ROAD = { x: -104.9, y: LOW + .12, z: -182.5, facing: Math.PI / 2, wide: 4 } as const, YARDS = { x: -165.6, y: HEAD + .1, z: -118.45, facing: -Math.PI / 2, wide: 1.6 } as const;
/** the stalls against the restaurants' walls: x, z */ export const STALLS = [[-152.6, -181.5], [-152.6, -173.2], [-152.6, -163], [-152.6, -153.6]] as const;
/** shops in the walls of the lip's houses: x, z, and what they sell */ export const SHOPS = [[-146.45, -181.4, 'tea'], [-146.4, -166.2, 'roast'], [-146.4, -155, 'cakes'], [-146.9, -145.6, 'fish'], [-147.7, -121.6, 'noodles']] as const;
/** he who sits looks along +z of it */ export const BENCHES = [[-147.4, -176, -90], [-147.4, -160.4, -90], [-147.3, -150.6, -90]] as const;
