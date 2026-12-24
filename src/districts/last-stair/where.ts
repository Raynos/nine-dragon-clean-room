// Where the way up to Engine Row begins and ends: what its card and both its neighbours need. (plan.ts brings the whole stair with it.)
/** the plank bridge from the Hanging Village's topmost gallery to the narrow stair's lowest landing: its two ends, and how wide */
export const BRIDGE = { from: [-175.8, -156.6], to: [-178.1, -164.1], y: 362.5, wide: 1.3 } as const;
/** the gate on it, facing up the way */
export const HANGS = { x: -175.95, y: BRIDGE.y, z: -157.1, facing: Math.atan2(BRIDGE.to[0] - BRIDGE.from[0], BRIDGE.to[1] - BRIDGE.from[1]), wide: 1.6 } as const;
/** the gate at the row's rail, facing up the way: as ../engine-row/where.ts has it (STAIR) */
export const ROW = { x: -225.25, y: 450, z: -185.4, facing: -Math.PI / 2, wide: 3.8 } as const;
/** the rock between the two stairs */ export const SHELF = 400;
/** the gap in the board wall across the last street, one person wide */ export const GAP = { x0: -187.35, x1: -185.67, z: -166.05 } as const;
