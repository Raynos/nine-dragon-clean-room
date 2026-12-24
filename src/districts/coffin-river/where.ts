// Where things are in the stone cutters' street under Coffin Row: its lines, the two squares at the bridge pier and the gallery round it, the mouths of the stairs in the rock, and what the cutters have
// standing about. City metres. plan.ts makes the street of it, yard.ts what only it has.
import type { MourningName } from '../../look/catalogue/mourning';
import { lineOf } from '../quarter';

/** the paving, a finger over the city's own slabs */ export const Y = 113.52;
/** the houses' fronts, just before the rock, and the edge over the gorge: x, z, from the south to the north */
export const FACE: readonly (readonly [x: number, z: number])[] = [[-87.95, -77.2], [-86.85, -85.7], [-86.15, -91.6], [-85.65, -97.5], [-85.35, -103.5], [-85.05, -109.4], [-84.9, -115.4], [-84.85, -121.4], [-84.85, -166]];
export const RIM: readonly (readonly [x: number, z: number])[] = [[-81.3, -77.2], [-80.1, -85.7], [-79.4, -91.6], [-78.9, -97.5], [-78.6, -103.5], [-78.3, -109.4], [-78.2, -115.4], [-78.1, -121.4], [-78.1, -166]];
export const face = lineOf(FACE), rim = lineOf(RIM);
/** the pier of the bridges, which cuts the road in two; the gallery's and the squares' outer edge */
export const PIER = { x0: -88.7, x1: -72.3, z0: -131.93, z1: -129.29 } as const, OUT = -69;
/** the square south of the pier, the one north of it, and the head of the bridge over the gorge */
export const SOUTH = { z0: PIER.z1, z1: -124.6 } as const, NORTH = { z0: -136.6, z1: PIER.z0 } as const, HEAD = { x1: -72.3, z0: -153.2, z1: -146.2 } as const;
/** where the bridge leads out: its middle and its bearing */ export const BRIDGE = { x: -72.2, z: -149.6, facing: 82.4 } as const;
/** where the passages of the two stairs in the rock come out, level with the street; half as wide as this */
export const MOUTHS = [-122.8, -149.88, -158.56] as const, HALF = .82;
/** the ledge on the pier's northern side: he climbs it by the iron at its edge */
export const LEDGE = { x: -77.6, half: 2.2, z0: -134.2, z1: PIER.z0, y: Y + 4.75 } as const;

/** gravestones, finished ones and rough ones: x, z, turned by, how high, and whether its letters are in gold */
export const GRAVES: readonly (readonly [x: number, z: number, turn: number, high: number, gold: boolean])[] = [
  ...[-93.6, -94.6, -95.6, -96.6].map((z, i) => [-85.15 + .08 * i, z, 86, 1.15 + .13 * (i % 3), i !== 2] as const), [-79.6, -98.8, -90, 1.3, true], [-79.5, -100, -92, 1.05, false],
  [-84.25, -139.9, 90, 1.35, true], [-84.25, -141, 90, 1.1, true], [-84.25, -142.1, 88, 1.25, false], [-71.2, -125.25, 180, 1.5, true], [-72.5, -125.25, 184, 1.2, false], [-73.8, -125.25, 177, 1.35, true],
];
/** rough blocks: x, z, turned by, and their size */
export const BLOCKS: readonly (readonly [x: number, z: number, turn: number, wide: number, high: number, deep: number])[] = [
  [-75.4, -125.3, 4, 1.4, .8, .8], [-75.5, -125.3, 10, 1.1, .6, .6], [-77.2, -125.25, -4, 1.2, .7, .7], [-70.4, -134.6, 90, 1.4, .75, .9], [-79.3, -104.8, 88, 1.2, .55, .7], [-83.95, -161.4, 90, 1.1, .5, .7],
];
/** the hoist on the northern square: a block hangs in it */ export const HOIST = { x: -71.6, z: -135 } as const;
/** out of the makers' things: name, x, z, turned by, and how high over the paving */
export const MADE: readonly (readonly [name: MourningName, x: number, z: number, turn: number, up?: number])[] = [
  ['stone-doors', -85.25, -101.9, 87.5, .02], ['stone-doors', -84.75, -112.2, 89, .02], ['bronze-urn', -79.4, -88.6, -84], ['trestle-bench', -84.45, -105.2, 88], ['trestle-bench', -83.95, -143.6, 90], ['bronze-urn', -73.2, -152, 0], ['bronze-urn', -73.3, -147.2, 180],
  ['paper-lantern-white', -84.15, -117.4, 0, 2.7], ['paper-lantern', -84.15, -118.4, 0, 2.7], ['paper-lantern-white', -84.15, -119.4, 0, 2.7], ['flower-bank', -84.35, -152.2, 90], ['flower-bank', -84.35, -156.6, 90], ['wreath', -84.77, -153.8, 90, 1.6], ['wreath', -84.77, -155, 90, 1.7],
  ['altar-table', -82.85, -165.4, 0], ['incense-table', -80.5, -165.35, 0], ['chrysanthemums', -81.5, -165.3, 0], ['offering-house', -84.15, -163.2, 90], ['chrysanthemums', -71.85, -125.3, 20],
];
