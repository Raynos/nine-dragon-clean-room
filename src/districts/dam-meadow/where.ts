// Where the meadow behind the dam lies: what its card needs, which every player loads at the start. (plan.ts brings the rest with it.) City metres.
type XZ = readonly [x: number, z: number];

/** the grass's height, that of the road beside it */ export const Y = 250.12;
/** the eastern edge from south to north: the road's end, its wall over the corner, the dam's sea wall, and from the fifth on the drop to the water */
export const EAST: readonly XZ[] = [[-104.4, -203.8], [-104.4, -204.6], [-108.1, -212.4], [-99, -217.6], [-98.4, -218.8], [-98.7, -222], [-99.6, -230], [-101.2, -238], [-102.9, -245], [-103.6, -248.2]];
/** the fronts of the houses, and behind the last of them the rock */
export const WEST: readonly XZ[] = [[-121.3, -203.8], [-122, -214], [-122.6, -220], [-123.4, -226], [-124.5, -232], [-125, -237.2], [-138.2, -237.5], [-140.4, -248.2]];
/** the drop, along the water in the north and then the lake behind the dam: from its left to its right end as one looks over it */ export const DROP: readonly XZ[] = [[-140.4, -248.2], ...EAST.slice(4).reverse()];
export const SOUTH = -203.8, NORTH = -248.2;
/** the way in, in the wall over the corner between the road and the dam (../north-dam/plan.ts): its two ends, and the way out of the road */
export const GATE = { from: [-105.65, -206.8], to: [-107.2, -210.08], facing: Math.atan2(-.903, .429) } as const;
/** the bench, and which way one looks from it (degrees): along the dam with its lights. The boat's middle, and where its bow points */
export const BENCH = [-102.6, -233.4, 94] as const, BOAT = [-108.4, -240.6, 112] as const;
/** stones in the grass: from the way in to the bench, and from it to the boat and to the houses */
export const STEPS: readonly (readonly XZ[])[] = [[[-107, -208.6], [-109.8, -213.6], [-109.6, -220], [-107.6, -227], [-104.6, -232.4]], [[-107.6, -227], [-109.4, -233], [-109.6, -238.4]], [[-109.6, -220], [-114.4, -222.4], [-119.4, -222.6]]];
