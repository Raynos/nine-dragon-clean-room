// The way out of the round tower's top: over its bridge at 164 m to the platform on the rock, and from there in an open cage straight up, 86 m, to the Lantern Terrace. The bridge, the platform and the garden
// painted on them are the city's own. Measured on the city and its rock: on the cage's line nothing stands in its way. City metres.
type XZ = readonly [x: number, z: number];

/** One word opens it: the card and the opening in the terrace's railing (../lantern-terrace/plan.ts). It stays shut until it is ridden and walked by keys both ways (tools/walks/lantern-hoist.mjs) */
export const STANDS: boolean = false;
export const Y = 164, LOW = Y + .02, /** the terrace's paving */ TOP = 250.1, HIGH = TOP + .02;
/** the middle of the cage's floor at its two stops */ export const FOOT = { x: -49.2, y: LOW, z: 155.3 } as const, HEAD = { x: -49.2, y: HIGH, z: 155.3 } as const;
/** the cage: half its width, its height, how high over its floor the rope holds it; m/s with him in it, and empty */ export const CAGE = { half: 1.6, high: 2.7, cable: 3.5, pace: 7, empty: 20 } as const;
/** m from the cage's middle to its landings' gates: above in the east, below in the west */ export const GATE = 1.78;
/** the opening in the terrace's railing (z), and the boards from the cage to the paving */ export const GAP = [154.2, 156.6] as const, SILL = { x0: FOOT.x + 1.66, x1: -36.5 } as const;
/** the bridge: its middle, its turn (degrees), and in its own frame, x away from the tower: from the arch's wall to the platform, half as wide */
export const BRIDGE = { x: -73.9, z: 143.5, turn: -22, from: -22.5, to: 21.75, half: 2.42 } as const;
/** a point of the bridge's own frame in the city */
export const over = (x: number, z: number): XZ => { const a = BRIDGE.turn * Math.PI / 180; return [BRIDGE.x + Math.cos(a) * x + Math.sin(a) * z, BRIDGE.z - Math.sin(a) * x + Math.cos(a) * z]; };
/** the rails: both sides of the bridge from the arch on, and round the platform (in the bridge's frame, corner by corner) */
export const RAILS: readonly (readonly XZ[])[] = [[[-22.1, -2.42], [21.8, -2.42], [21.8, -3.1], [31.2, -3.1], [31.2, 3.68], [21.8, 3.68], [21.8, 2.42], [-22.1, 2.42]]];
/** arches with lanterns over the bridge: how far along */ export const ARCHES = [-16.5, -6, 4.5, 15] as const;
