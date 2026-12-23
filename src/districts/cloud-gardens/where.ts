// Where everything in the first garden stands, in the city's metres. Measured on the city's own pieces (54ab8281): the roof of the white arcades is its floor, and the
// tea house, the garden stair and the block under the upper landing stay solid as the city has them; here they get their look.
export type XZ = readonly [number, number];
export interface Rect { x0: number; x1: number; z0: number; z1: number }
/** the garden's floor, the upper landing's */ export const Y = 412, TOP = 421.6;
export const GARDEN: Rect = { x0: 205.92, x1: 235.4, z0: -143.52, z1: -115.52 };
/** The city's own floor ends before the garden does, along the white wall and at the south-west corner: under these the garden brings its own, or he sinks half a metre through the paving */
export const FLOORS: readonly Rect[] = [{ x0: 205.92, x1: 235.4, z0: -117.2, z1: -115.52 }, { x0: 205.92, x1: 214.2, z0: -143.52, z1: -142.4 }];
/** the red bridge from the ballroom comes in here: the middle of its way, and how wide it is */
export const BRIDGE = { z: -123.77, wide: 4.4 } as const;
/** the white wall with the round gate in it: its face, and from where to where */
export const GATE = { x: 206.75, thick: .5, z0: -128.9, z1: -118.6, high: 5, /** the round opening's middle over the floor, and its half width */ up: 1.75, r: 2.1 } as const;
export const TEA: Rect & { high: number } = { x0: 226.8, x1: 232.8, z0: -131.62, z1: -122.62, high: 4 };
/** the block under the upper landing */
export const PIER: Rect = { x0: 228.3, x1: 235.3, z0: -122.22, z1: -116.82 };
/** the stair along the east edge: up to the north, a landing half way */
export const STAIR = { x: 234.2, wide: 2, rail: [233.25, 235.15], flights: [{ z: [-139.79, -132.49], y: [Y, 416.8], n: 27 }, { z: [-130.58, -122.83], y: [416.8, TOP], n: 27 }], landing: { z0: -132.64, z1: -130.44, y: 416.8 } } as const;
/** the lawns; between them goes the path from the gate to the tea house, and one along the south */
export const LAWNS: readonly Rect[] = [{ x0: 209.4, x1: 224.4, z0: -140.6, z1: -126.4 }, { x0: 209.4, x1: 226.2, z0: -121.2, z1: -117.4 }];
/** the water: a stone channel a hand wide along the path, from a spout at the tea house to the west edge */
/** the north wall's end, built up against the pier: behind it a strip of floor ends over the drop */ export const END = { x0: 227.95, x1: 228.35, z0: -116.86, z1: -115.62, high: 2.9 } as const;
/** the way from the round gate to the tea house */ export const PATH: Rect = { x0: GARDEN.x0, x1: 226.8, z0: -125.45, z1: -121.9 };
export const RILL = { z: -125.75, x0: 207.6, x1: 224.9, wide: .3, /** its water, above the city's slab */ y: Y + .025 } as const;
/** the pines cut into clouds: where they stand, how high, and which way they lean (degrees) */
export const CLOUDS: readonly { at: XZ; high: number; lean: number }[] = [{ at: [212.2, -137.6], high: 4.4, lean: 20 }, { at: [221.6, -129.4], high: 3.3, lean: 200 }, { at: [218.4, -139], high: 2.6, lean: 110 }, /* the garden's landmark, seen first by whoever comes in */ { at: [217.3, -118.5], high: 5.6, lean: 160 }, { at: [223.2, -119.2], high: 2.7, lean: 60 }];
/** the gardeners' door in the white wall, always shut: whoever works here comes in by it. Its middle, half its width, its height */
export const DOOR = { x: 212, z: -115.96, half: .55, high: 2.05 } as const;
/** clipped hedges: from, to, half thick, high */
export const HEDGES: readonly { from: XZ; to: XZ; half: number; high: number }[] = [
  { from: [225.1, -140.4], to: [225.1, -133.2], half: .38, high: .95 }, { from: [209.8, -141.2], to: [224.2, -141.2], half: .3, high: .55 }, { from: [208.9, -139.9], to: [208.9, -130.2], half: .3, high: .55 },
];
export const within = ({ x0, x1, z0, z1 }: Rect, x: number, z: number, more = 0): boolean => x > x0 - more && x < x1 + more && z > z0 - more && z < z1 + more;
