// Where the dam gardens lie: what their card needs, which every player loads at the start. (plan.ts brings the rest with it.) City metres.
type XZ = readonly [x: number, z: number];

/** the paving's height, that of the road beside it */ export const Y = 250.12;
/** the western edge from south to north: the road's low wall, the dam's sea wall, and from the third last but two on the drop to the water */
export const RIM: readonly XZ[] = [[95, -178.6], [93.4, -182], [92.3, -186], [92.3, -204], [93.4, -206], [96.9, -211.8], [94.9, -214], [87.6, -218], [84.9, -219.6], [85.9, -228], [87.1, -236], [88.9, -244], [89.9, -248.2]];
/** the drop, from the dam's wall to the north and along the water to the rock in the east */ export const DROP: readonly XZ[] = [...RIM.slice(8), [127.4, -248.2]];
export const SOUTH = -178.6, NORTH = -248.2, EAST = 120.5, HOUSES = 108.4;
/** the way in from the road: z from and to, and the wall's x there */ export const GATE = { z: [-189.1, -185.5], x: 91.5 } as const;
/** the middle of the way to the field, and half its width; the lane before the houses */ export const WAY = { x: 98.8, half: 1.6 } as const, LANE = 105.7;
/** the terrace over the water begins here */ export const TERRACE = -240;
/** the bench under the pine, from which one sees the dam */ export const VIEW: XZ = [88.9, -233.4];
/** the runs of the hens: x0, x1, z0, z1; the gate is in the side towards the way, at that z */ export const RUNS = [{ x0: 92.7, x1: 96.7, z0: -204.2, z1: -196.2 }, { x0: 112, x1: 120, z0: -247.4, z1: -241.4 }] as const;
