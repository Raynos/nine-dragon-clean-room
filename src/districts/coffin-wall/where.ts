// Where things are in the coffin makers' street: its lines, the hall, the stair's mouth, and what the makers have standing about. City metres. plan.ts makes the street of it, hall.ts what only it has.
import type { MourningName } from '../../look/catalogue/mourning';
import { lineOf } from '../quarter';

/** the paving, a finger over the city's own slabs */ export const Y = 206.5;
/** the houses' fronts, just before the rock, and the edge over the gorge: x, z, from the south to the north */
export const FACE: readonly (readonly [x: number, z: number])[] = [[-94.95, -83.4], [-94, -91.8], [-93.4, -97.7], [-92.92, -103.6], [-92.55, -109.5], [-92.33, -115.4], [-92.2, -121.4], [-92.2, -150.8]];
export const RIM: readonly (readonly [x: number, z: number])[] = [[-87.7, -83.4], [-86.8, -91.8], [-86.1, -97.7], [-85.4, -106], [-84.95, -115], [-84.9, -121], [-84.9, -169.1]];
export const face = lineOf(FACE), rim = lineOf(RIM);
/** the square before the hall: its western side; the street north of it; the bridge's head */
export const SQUARE = { x: -91.5, z0: -169.1, z1: -150.8 } as const, NORTH = { x0: -93.1, x1: -78.5, z0: -176.2, z1: -169.1 } as const, BRIDGE = { x: -78.2, z: -172.55, facing: 112.7 } as const;
/** the hall in the rock, and the gate to it */ export const HALL = { x0: -99.2, x1: -92.1, z0: -165.5, z1: -152.7, ceiling: 210.05, gate: [-161.25, -156.95] } as const;
/** where the passage of the stair in the rock comes out, lower than the street: its floor, its middle, and how far its steps reach into the street */
export const MOUTH = { y: 205.56, z: -122.81, half: .8, x1: -89.9, steps: 5 } as const;

/** where the funeral rests before the hall: on two trestles so high (funeral.ts) */ export const REST = { x: -89.3, z: -157, high: .55 } as const;

/** white lanterns over the way, from house to post (hall.ts, ARCHES), and red ones before the hall and in the north */
export const ARCHES = [-86.6, -105.95, -124.6, -150.9] as const;
/** what the makers have standing about: name, x, z, turned by, and how high over the paving */
export const MADE: readonly (readonly [name: MourningName, x: number, z: number, turn: number, up?: number])[] = [
  // in the hall: two at the benches, finished ones along the back wall, boards at the sides, and the altar of the trade
  ['joiner-bench', -95.6, -156, 0], ['trestle-bench', -95.6, -162.4, 180], ['open-coffin', -97.9, -159.1, 90], ['coffin', -98.6, -154.6, 90], ['coffin', -98.6, -154.6, 90, .76], ['coffin', -98.6, -163.6, 90], ['coffin', -98.6, -163.6, 90, .76], ['plank-shelves', -94.4, -165, 0], ['plank-shelves', -96.3, -165, 0], ['plank-shelves', -94.4, -153.2, 180],
  ['wood-shavings', -95.2, -157.3, 30], ['wood-shavings', -96.2, -161.1, 200], ['saw-stand', -93.2, -153.5, 180],
  // before the hall
  ['coffin', -90.95, -153.6, 90], ['coffin', -90.95, -153.6, 90, .76], ['wreath', -91.42, -162.6, 90, 1.5], ['wreath', -91.42, -163.4, 90, 1.7], ['flower-bank', -91, -164.7, 90], ['flower-bank', -91, -166.2, 90],
  // the mourners' end: the altar with its incense, and the burner for paper
  ['incense-table', -84.6, -175.3, 0], ['altar-table', -82.4, -175.5, 0], ['flower-bank', -80.6, -175.5, 0], ['paper-burner', -85.6, -167.9, -90],
  // the stone cutters
  ['stone-doors', -92.78, -101.2, 85.4, .02], ['bronze-urn', -86.6, -98.3, -90], ['stone-doors', -92.62, -104.4, 86.4, .02], ['trestle-bench', -91.9, -99.4, 90],
  // the lantern painters and paper folk
  ['paper-horse', -91.6, -109.2, 60], ['offering-house', -91.5, -107.4, 90], ['paper-robe', -91.95, -111.4, 90, 2.4], ['paper-robe', -91.9, -112.7, 90, 2.4], ['paper-lantern-white', -91.2, -115.2, 0, 2.7], ['paper-lantern', -91.2, -116, 0, 2.7], ['paper-lantern-white', -91.2, -116.8, 0, 2.7], ['paper-lantern', -91.2, -117.6, 0, 2.7], ['joiner-bench', -91.6, -116.4, 90],
  ['chrysanthemums', -85.6, -126.2, 0], ['chrysanthemums', -85.5, -125.8, 70], ['coffin', -91.3, -142.6, 90], ['coffin', -91.3, -145.2, 90], ['wreath', -92.12, -141.2, 90, 1.6], ['wreath', -92.12, -148.4, 90, 1.6], ['flower-bank', -93.4, -88.9, 100],
];
