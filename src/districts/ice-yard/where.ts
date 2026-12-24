// The ice yard, in city metres: what its card, its plan and its people all need. (The card is loaded by every player at the start: nothing heavy here.)
/** One word opens it. It stays shut until it is walked by keys (tools/walks/ice-yard.mjs) */ export const STANDS: boolean = false;
/** the city's own ground, behind the Drowned Market */ export const Y = 64;
/** the carp out of ice, and which way it leaps (degrees) */ export const CARP = { x: 44.5, z: 110, turn: 24 } as const;
/** the ice the children slide on */ export const RINK = { x0: 36.6, x1: 43.4, z0: 118.2, z1: 124 } as const;
/** stacks of blocks: x, z, turn, blocks side by side (1 m), one over the other (.5), one behind the other (.5) */
export const STACKS: readonly (readonly [x: number, z: number, turn: number, wide: number, high: number, deep: number])[] = [[34.1, 94.6, 90, 3, 5, 2], [34.1, 104, 90, 3, 4, 2], [34.1, 114.2, 90, 3, 5, 2], [34, 131.4, 90, 2, 3, 2], [48.4, 131.2, 39, 3, 3, 2], [75.6, 109.4, -70, 3, 4, 2], [60.6, 143.8, 25, 2, 2, 2]];
/** where a block is sawn */ export const SAW = { x: 39.6, z: 101.2, turn: 12 } as const;
/** the table with three blocks in which something is frozen */ export const SHOWN = { x: 53.4, z: 101.4, turn: -62 } as const;
/** lanterns out of ice, a candle in each */ export const LIGHTS: readonly (readonly [x: number, z: number])[] = [[72.5, 135.2], [72.4, 145.6], [65.6, 150.4], [60.4, 157.4], [76.4, 159.6], [67.4, 122.6], [67.4, 106.2]];
/** benches: x, z, and the way one looks from them */ export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[44.4, 115.3, 180], [35.3, 120.6, 90], [66.9, 114.4, 90]];
