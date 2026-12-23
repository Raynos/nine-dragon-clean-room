// The street that goes on from Station Road to the north, under the great arch: 50 m between a terrace over the drop and a goods yard, to the open stair
// that climbs 80 m up to Tower Road. Way, houses and stair are the city's own (878defec). Measured as Station Road is, from its south end, + to the yard.
import { drop } from '../station-road/drop';
import { measure } from '../station-road/along';
import { Y } from '../station-road/plan';
import type { Wall } from '../station-road/walls';
import type { Front, StreetPlan } from '../../look/street/plan';

export { Y };
const WAY = [[141.33, -48.17], [137.5, -54.9], [133, -62], [129.6, -66.7], [123.8, -71], [117, -74.8], [113, -76.6], [107.3, -79.7], [103.35, -82.2]] as const;
export const EAVES = Y + 9.4;
export const { on, LONG } = measure(WAY.map(([x, z]) => [x, Y, z]));
/** the paving's edges (metres across) */ export const EDGE = -3.98, KERB = 3.7;
type XZ = readonly [number, number];
/** The row of six houses behind the yard, each a step further back: its corners at the yard, north-west, south-west and south-east (there the next house begins) */
const HOUSES: readonly (readonly [XZ, XZ, XZ])[] = [
  [[132.01, -80.36], [134.08, -74.6], [144.2, -78.22]], [[125.98, -81.55], [126.97, -78.32], [132.17, -79.92]], [[120.84, -84.02], [121.69, -80.4], [126.02, -81.42]],
  [[116.79, -87.43], [117.47, -83.37], [120.86, -83.93]], [[113.86, -91.55], [114.33, -87.12], [116.79, -87.38]], [[112.01, -97.2], [112.35, -91.29], [113.88, -91.38]],
];
const front = (id: string, left: XZ, right: XZ, ground: 'shops' | 'homes', door?: number): Front => ({ id, left, right, deep: 9, ground, foot: [Y, Y], top: EAVES, corner: true, doors: door === undefined ? [] : [{ id: `${id} door`, at: door, y: Y, wide: 1.2, high: 2.5, open: false }] });
/** shops look to the street in the south, doors of homes to the west (the last house's shop too, for whoever comes down the stair) */
export const FRONTS: readonly Front[] = HOUSES.flatMap(([a, b, c], i) => [front(`house ${i + 1}, west`, a, b, i === 5 ? 'shops' : 'homes', i === 5 ? undefined : 1.7), ...(i < 5 ? [front(`house ${i + 1}, south`, b, c, 'shops')] : [])]);
export const PLAN: StreetPlan = { id: 'station-road-north', seed: 24141, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z], free: 6 })), fronts: FRONTS };

/** x at a z on a line of places that goes north */
const lineAt = (points: readonly XZ[]) => (z: number): number => { let i = 0; while (i + 2 < points.length && z < points[i + 1]![1]) i++; const [a, b] = [points[i]!, points[i + 1]!]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); };
/** what closes it in the west, beside the shutter over the street: a wall from the railing to the house north of the stair. And two short ones behind the stair, over holes in the rock */
export const GATE = { x: 103.35, z: -82.2, facing: -1.7325, wide: 8.4 } as const;
export const WALLS: readonly Wall[] = [{ from: [101.2, -69], to: [102.67, -78.05] }, { from: [104.03, -86.35], to: [108.95, -116.8] }, { from: [122.3, -100], to: [122.3, -97.3] }, { from: [120.6, -112.8], to: [120.6, -116.4] }];
/** the railing over the drop, from its left to its right end: beside the arch's foot, then along the terrace. Its gap is the head of the stair down to Red Door (../stair-to-red-door) */
export const EDGES = drop([[138.5, -45.12, 137.4, -47.8], [137.05, -50.3, 135.78, -50.5], [131.82, -51.1, 130.6, -51.3], [130.6, -51.3, 126.6, -53.6], [126.6, -53.6, 120.8, -58], [120.8, -58, 112, -64], [112, -64, 101.7, -70.1]]);
const side = (across: number): XZ[] => Array.from({ length: 26 }, (_, i) => { const { at } = on(LONG * i / 25, across); return [at[0], at[2]]; });
const kerb = lineAt(side(KERB)), left = lineAt(side(EDGE));
/** the raised ground: x of its edges at a z, the terrace in the west and the yard with the stair's forecourt in the east */
export const TERRACE = { z0: -51.4, z1: -80.6, west: lineAt([[131, -51.1], [126.6, -53.6], [120.8, -58], [112, -64], [101.7, -70.1], [102.9, -80]]), east: left } as const;
export const YARD = { z0: -51, z1: -117, west: (z: number): number => z > -79.4 ? kerb(z) : Math.min(kerb(Math.max(z, -85.6)), 200) + (z < -85.6 ? (z + 85.6) * -.16 : 0), east: lineAt([[145.2, -51], [145.2, -78], [134, -80], [128, -84], [123.5, -90], [123.5, -117]]) } as const;
/** metres along: lamps at the street's west side, and places in the yard and at the stair's foot (x, z, and where they look) */
export const LAMPS = [9, 24, 39] as const, INNER = [[132.4, -72.6, 100], [113.2, -84.6, 215], [109.4, -99.5, 100], [110.2, -113.2, 60]] as const;
/** the goods shed: the north end of its front, which looks to the west, and how long it is */
export const SHED = { x: 144.4, z: -78, long: 27.1 } as const;
/** benches on the terrace, with the evening before them: x, z and the way they look (degrees) */
export const BENCHES = [[122.3, -59.2, 215], [113.6, -65.1, 215]] as const, BIN = [118.2, -62.1, 215] as const;
/** the stair's landings: at each end one every 6.67 m (x, y, z, and the underside above it) */
export const LANDINGS: readonly (readonly [number, number, number, number])[] = Array.from({ length: 12 }, (_, i) => [[114.2, Y + i * 20 / 3, -108.3, Y - .1 + (i + 1) * 20 / 3 - .62], [120.9, Y + (i + .5) * 20 / 3, -109.3, Y - .1 + (i + 1.5) * 20 / 3 - .48]] as const).flat();
