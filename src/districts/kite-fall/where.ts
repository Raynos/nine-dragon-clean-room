// Where the cut kites come down: the ledge of rock 65 m under the Kite Roofs, between Goodnight Bridge's ball court and the long truss bridge over Station Road. City metres.
/** One word opens it: the card, and what one sees of it. It stays shut until it is walked by keys (tools/walks/kite-fall.mjs) */
export const STANDS: boolean = false;
/** our slabs, 2 cm over the city's own, which lie at 330.08; the truss bridge's planks */ export const Y = 330.1, BRIDGE = 330.02;
type XZ = readonly [x: number, z: number];
/** The truss bridge, the city's: `s` metres along it from the yard, `q` metres from its middle (to the right as one walks out). Between two posts at its end it goes on to a platform on the tower */
const UX = -.767, UZ = .641; export const span = (s: number, q = 0): XZ => [218.6 + UX * s - UZ * q, 37.5 + UZ * s + UX * q];
/** degrees one looks when one walks out over it */ export const OUT = -50.1; export const LONG = 42.4;
/** the platform behind the posts, on the tower's side, the city's too: where one stands to let a kite go, looking up the gorge */ export const PLATFORM = { x: 171.6, z: 68.2, turn: -137 } as const;
/** the way: from the ball court through the yard, past the huts, between the houses, to the bridge's head */
export const WAY: readonly XZ[] = [[181.4, -69], [183.6, -62], [189.6, -56.4], [196.6, -50], [200.9, -44], [201, -37], [201.6, -31], [202.9, -24], [203, -19], [204.6, -14], [207.6, -8], [209.4, 0], [213.6, 8.4], [215.7, 16.6], [216.6, 20.4], [218, 24.4], [219.6, 29], [220, 35]];
/** the edge towards the gorge, from the south to the north, and the houses' side */
export const RIM: readonly XZ[] = [[215.4, 40], [217.4, 35], [217, 28], [215.8, 21], [214, 15.6], [211.8, 9], [208.4, 2], [206, -4], [204.2, -12], [199.2, -19], [195.6, -29], [193.8, -41], [192.2, -50], [187.4, -54], [180.4, -60], [177.4, -64], [176.6, -70]];
export const WALLS: readonly XZ[] = [[222.6, 40], [231, 36], [231, 31], [222.6, 26], [221, 20], [223.4, 14], [223.4, 6], [220.4, 0], [216.4, -6], [215.2, -14], [220.4, -22], [221, -30], [213.4, -34], [213.6, -41], [210, -47.6], [201.6, -50], [200, -56], [185.6, -61], [184.6, -70]];
/** cane masts on the rim, and how high over the slabs their heads are */ export const MAST = 6.6; export const MASTS: readonly XZ[] = [[194.4, -44.6], [195, -36.4], [196.6, -28], [203.2, -13.8], [206.4, -4.4], [209.6, 2.8], [212.8, 9.8], [214.8, 18.4]];
/** the net that is hung out over the gorge between the first three masts: from z to z, and how far it reaches out */ export const NET = { z0: -44.6, z1: -28, out: 4 } as const;
/** lines from a mast's head to a house, on which kites hang: which mast, and where the other end is */ export const LINES: readonly (readonly [mast: number, x: number, z: number, up: number])[] = [[0, 214, -47.6, 6.2], [1, 214.2, -38, 6.4], [2, 221.4, -26, 6.6], [3, 217.4, -12, 6.4], [4, 220.6, -2, 6.4], [5, 223.6, 4.6, 6.4], [6, 223.6, 12.4, 6.6], [7, 230.4, 31, 6.8]];
