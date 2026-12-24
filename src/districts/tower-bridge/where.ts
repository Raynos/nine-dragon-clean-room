// The lamp bridge lies along the axis of the spiral's bay -131, so it is written in that bay's metres (../ring-foot/where.ts): z falls outwards, away from the tower.
export const BAY = -131;
/** where it begins at the tower's door, where the city's truss begins, and where the makers' street begins; half of what one walks on */
export const NEAR = -6.4, TRUSS = -10.2, FAR = -63.8, HALF = 2.42;
/** the paving over the city's own planks */ export const TOP = .075;
/** the roofed middle: from, to */ export const ROOFED = [-45, -27] as const;
/** her stall with the lamps, and his winch with the basket: x0, x1, z0, z1, height */
export const STALL = { x0: .85, x1: 1.5, z0: -22.4, z1: -18.6, high: .92 } as const, WINCH = { x0: 1.5, x1: 2.3, z0: -51, z1: -49.8, high: 1 } as const;
/** the lantern posts, on both sides in turn */
export const POSTS: readonly (readonly [x: number, z: number])[] = [-12, -15.6, -24.6, -47.4, -54.2, -57.6, -61].map((z, i) => [i % 2 ? 2.3 : -2.3, z] as const);
