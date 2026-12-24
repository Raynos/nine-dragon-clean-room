// Where everything is in the freight yard by the company's edge gate, in the city's metres. A deck 104 m up at the city's rim, 34 m wide and 21 deep: the city to the
// north, open air on the other three sides. Three tracks run across it from shed to shed; outside its west rim, on a trestle, the line that leaves the city.
export type V2 = readonly [x: number, z: number];
/** the deck */ export const YARD = 104;
/** the middle of it: the zero of the game that is played here */ export const ZERO = { x: -186.2, z: 235.5 } as const;
/** its rims. North and south are the fronts of the sheds */ export const RIM = { west: -203.3, east: -169.1, north: 225.2, south: 246 } as const;
/** the three tracks, where cars roll by themselves */ export const TRACKS = [-196.7, -188.2, -179.7] as const;
/** the sheds at both ends, which the cars come out of and go into: so wide, so deep, so high */
export const SHED = { west: -198.5, east: -177.4, deep: 7.4, /** the southern one, which ends at the city's side */ south: 3.45, high: 4.2, /** the holes in their fronts */ hole: 1.55, top: 3.35 } as const;
/** a car that rolls: half its width, half its length, the height of its roof */ export const ROLLS = { half: 1.1, long: 3.1, top: 2.95 } as const;
/** crates, sleepers and drums to hide behind: [x, z, half its width, half its depth, how high], by the zero */
export const PILES: readonly (readonly [number, number, number, number, number])[] = [[-14.6, -6.5, 1.1, 1.1, 2], [-6.3, 1.2, .7, 1.1, 2], [2.3, -1, .7, 1.1, 2], [2.3, 8, .7, 1.1, 2], [11.2, -7.6, 1.1, 1.1, 2]];
/** where he begins, by the zero: at the foot of the stair */ export const START: V2 = [-14.6, 3.5];

/** the signal box on its legs, and the stair up to it along the west rim */
export const BOX = { west: -203.2, east: -198.6, north: 241.9, south: 246, floor: YARD + 4.2, sill: 1, eaves: 2.5 } as const;
export const STAIR = { west: -203.2, east: -201.95, foot: 234.5, head: BOX.north } as const;
/** the height of the stair at that z */ export const stairAt = (z: number): number => YARD + (BOX.floor - YARD) * Math.min(1, Math.max(0, (z - STAIR.foot) / (STAIR.head - STAIR.foot)));
/** in it: the desk under the west window with her book, the lever frame, and the stove */
export const DESK = { x: -202.6, z: 243.9, high: .76 } as const, LEVERS = { x: -200.6, z: 245.4 } as const, BRAKE = { x: -200, z: 245.3 } as const, STOVE = { x: -199.1, z: 242.5 } as const;

/** the gate house: its window looks to the tracks */
export const HOUSE = { west: -176.9, east: -170.7, north: 239.5, south: 245.3, high: 3.1, /** the window in its west wall */ from: 240.6, to: 243.6, sill: .95, top: 2.35 } as const;
/** the way in on foot, a gap in the east fence (its middle, half its width). Shut until the stair behind it is open (`yard-stair`) */
export const GAP = { z: 230.3, half: 1 } as const;
/** the lift by which one comes and goes, in the corner towards the city */
export const LIFT = { x: -171, z: 226.9, half: 1.5 } as const;

/** The line out of the city: a trestle beside the west rim, with the gate at its end and a siding before that */
export const LINE = { x: -207, from: 200, to: 336, gate: 282 } as const;
export const SIDING = { x: -202.9, from: 265, to: 271, end: 280 } as const;
/** the platform before the gate */ export const PLATFORM = { west: -211.5, east: -200.6, north: 263, south: 283 } as const;
/** ten water cars: how long one is, from one to the next, and where the first of them stands. The fourth and the seventh stand beside the yard */
export const CARS = { n: 10, long: 4.4, every: 5.1, first: 257 } as const;
/** where a car stands, 1 to 10 */ export const carZ = (n: number): number => CARS.first - (n - 1) * CARS.every;
/** where the four sit round their table, from its middle; and the slate on the wall behind it */
export const TABLE = { x: (HOUSE.west + HOUSE.east) / 2 - .4, z: (HOUSE.from + HOUSE.to) / 2 } as const, SEATS = [[0, -.82], [.82, 0], [0, .82], [-.82, 0]] as const, SLATE = { x: HOUSE.east - .22, z: 241.2 } as const;
