// The slag heap behind the Foundry, in city metres: the yard before the gate with the heap and the crane that tips over it, the gap between the brick house and the rolling street, and the
// back yard with the one furnace that belongs to nobody but the Stoker. The brick house and the raised street are the city's own. (Every player loads the card, so nothing heavy here.)
type XZ = readonly [x: number, z: number];
/** a hair over the city's ground, which is 64 */ export const Y = 64.04;
/** the gate to the workers' square, in their wall: its middle, half as wide as its opening */ export const GATE = { x: -126.4, z: 165, half: 2.4 } as const;
/** the heap: its middle, how far its foot runs out, how high it is, and the hollow on top with what was tipped last */ export const HEAP = { x: -107.8, z: 164.6, r: 5.7, high: 8.4, bowl: 1.5 } as const;
/** the crane: its foot, half as wide, where its arm goes out, and how far the arm reaches over the heap's middle */ export const CRANE = { x: -118.4, z: 170.6, half: 0.85, high: 25, over: 1.8 } as const;
/** the ladle hangs so high over the ground */ export const LADLE = { up: 11.8, r: 1.15, high: 2.1 } as const;
/** the Stoker's: his tank, where he pumps, his mark, and his furnace with its mouth to the south */
export const TANK = { x: -121.2, z: 190.6, r: 0.42, high: 1.75 } as const, PUMP: XZ = [-120.2, 189.8], MARK: XZ = [-119.6, 187.2], FURNACE = { x: -121, z: 195.2, wide: 1.5, deep: 1.2, high: 2.5, pipe: 9.5 } as const;
/** what one walks on: cinders in the yards and between them; from x to x, from z to z */ export const CINDERS = [[-126.4, -104, 156, 173.4], [-104, -98, 156, 169], [-118, -105, 173.4, 182.4], [-126.4, -109, 182.4, 190], [-126.4, -113, 190, 199]] as const;
/** boxes of scrap to climb: middle, half as wide and as deep, foot, top, turn. The last is as high as the eaves of a shed, and something lies on it */
export const SCRAP: readonly (readonly [x: number, z: number, hx: number, hz: number, y0: number, y1: number, turn: number])[] = [
  [-122.9, 158, 0.9, 0.8, 0, 0.95, 8], [-124.6, 158.2, 1, 1.1, 0, 1.9, -4], [-124.8, 160.4, 0.9, 1, 0, 2.8, 5], [-101.9, 158.4, 1.1, 0.8, 0, 1.1, -12], [-120.2, 172.1, 0.9, 0.7, 0, 1.2, 0], [-124.9, 183.9, 0.7, 0.7, 0, 1.1, 14],
];
/** the shift's door in the brick house, to the south: its middle, and half as wide */ export const DOOR = { x: -122.4, z: 173, half: 0.75, high: 2.3 } as const;
/** pots on wheels, still red, on their way to be tipped: x, z, turn */ export const POTS: readonly (readonly [x: number, z: number, turn: number])[] = [[-119.8, 157.3, 80], [-109.6, 172.2, 20], [-101.4, 164.2, 10]];
/** the fire baskets that give light where the heap does not: x, z */ export const BASKETS: readonly XZ[] = [[-122.6, 162.2], [-122.6, 168.2], [-109.6, 175.6], [-115.8, 180.8], [-125, 186], [-115.6, 192]];
/** the way through: from the gate past the heap, through the gap, to the Stoker; and in from the south */ export const WAY: readonly XZ[] = [[-125, 165], [-118, 164.6], [-115.4, 168.4], [-112.6, 173], [-112.4, 181], [-114.4, 185], [-118, 185.4]], SOUTH: readonly XZ[] = [[-111, 157], [-115.4, 161], [-117, 164.6]];
