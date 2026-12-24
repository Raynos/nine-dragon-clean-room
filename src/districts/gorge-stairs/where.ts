// Where the public stair up the gorge begins and ends, for its own files and for its neighbours. City metres.

/** the coffin makers' paving, the landing of the public stair that is nearest to it, and the paving of the north road */ export const LOW = 206.5, LANDS = 209.17, TOP = 250;
/** the terrace before the lift tower, level with the coffin makers' street, and the iron steps outside the bay window up to the stair's landing */
export const TERRACE = { x0: -82.9, x1: -77.9, z0: -180.3, z1: -176.1 } as const, STEPS = { x0: -79.75, x1: -77.9, z0: -186.1, z1: -181.3, many: 16 } as const, DECK = { x0: -81.7, x1: -77.9, z0: -188.1, z1: -186.1 } as const;
/** out of the coffin makers' street on to the terrace, looking up the gorge */ export const BELOW = { x: -80.7, y: LOW, z: -176.15, facing: Math.PI, wide: 4.2 } as const;
/** and at the head out on to the north road, over the city's slab */ export const ROAD = { x: -96.6, y: TOP + .1, z: -182.5, facing: -Math.PI / 2, wide: 4 } as const;
