// The casting floor of the Foundry, in city metres: the hall of rusty pillars north of the slag road. Two cupolas are tapped in turn; the iron runs through the sand into a bed of pigs and into the mould of
// a great wheel. The pillars, what they carry and the ground are the city's own. (Every player loads the card, so nothing heavy here.)
type XZ = readonly [x: number, z: number];
/** a hair over the city's ground, which is 64 */ export const Y = 64.04;
/** the city's pillars: where their rows and columns stand, and half as wide */ export const PILLARS = { x: [-138.5, -132, -125.5, -119, -112.5], z: [50, 58, 66], half: .45 } as const;
/** the sand: from x to x, from z to z. (North of z 49.6 lies the foot of a pillar of the city, and a way of somebody else's.) */ export const SAND = [-136.4, -109.8, 49.6, 72.2] as const;
/** where one comes in from the slag road, between what stands by its pillars */ export const DOOR = { x: -121.6, z: 72, wide: 4.6 } as const;
/** the two furnaces, their mouths to the south: middle, how wide, how high up to the shoulder, and the top of the pipe */
export const CUPOLAS: readonly XZ[] = [[-128.75, 53.4], [-115.75, 53.4]], CUPOLA = { r: 1.4, high: 8.4, pipe: 13.6 } as const;
/** the bed of pigs before the first: the sow from z to z, and the pigs on both sides of it: how many, how long, how wide */
export const BED = { x: -128.75, z0: 57.5, z1: 65, pigs: 9, long: 1.85, wide: .3 } as const;
/** the mould of the wheel before the second */ export const WHEEL = { x: -115.75, z: 61.7, r: 2.35, rim: .34, spokes: 7 } as const;
/** crucibles in round pits with a kerb of iron: x, z */ export const PITS: readonly XZ[] = [[-124.1, 52], [-120.4, 52], [-129.2, 69.4], [-115.4, 69.6]], PIT = { r: .95, high: .62 } as const;
/** moulding boxes, stacked: middle, half as wide and as deep, top, turn. One can climb them, and something lies on the last */
export const BOXES: readonly (readonly [x: number, z: number, hx: number, hz: number, top: number, turn: number])[] = [[-134.95, 64.7, .8, .75, .95, 4], [-135.15, 62.9, .85, .85, 1.9, -3], [-135.1, 60.9, .9, .9, 2.8, 2], [-110.9, 55.2, .75, 1.1, 1.4, 6]];
/** the bench where the patterns are pressed into the sand: its middle, half as wide and as deep */ export const BENCH = { x: -135.2, z: 53.4, hx: .5, hz: 1.7, high: .86 } as const;
/** the beam between the pillars, and the finished wheel that hangs from it */ export const BEAM = { z: 58, x0: -132, x1: -112.5, up: 8.2, hangs: -122.25, r: 1.15, at: 4.3 } as const;
/** in, through the middle; and round by the beds to the bench */ export const WAY: readonly XZ[] = [[-121.6, 72], [-122.2, 66], [-122.2, 56]], ROUND: readonly XZ[] = [[-122.2, 67.3], [-128.6, 67.1], [-133.2, 67.3], [-133.2, 56]];
