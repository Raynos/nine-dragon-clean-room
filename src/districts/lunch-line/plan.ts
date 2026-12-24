// The lunch line's yard as a piece of the city: the ground and the houses are the city's own; the rope, the wheel, the sheds and the tables are made in made.ts, and round them stands what a kitchen leaves.
import { lineOf, type Quarter } from '../quarter';
import { made, solids } from './made';
import { EDGE, FRONTS, NORTH, SOUTH, WAY, Y } from './where';

/** paved from the houses to the road's low wall */ const west = lineOf(FRONTS.flatMap(([x, a, b]) => [[x, a - .01], [x, b + .01]] as const)), east = lineOf(EDGE);
export const QUARTER: Quarter = {
  plan: { id: 'lunch-line', seed: 4141, bare: true, way: [...SOUTH, ...WAY, ...NORTH].map(([x, z]) => ({ at: [x, Y, z], free: 1 })), yard: 4, fronts: [] },
  y: Y, ground: [[west, east, -98.5, -84.6], [west, east, -112.8, -98.5], [west, east, -128, -112.8], [west, east, -146.6, -128]], rails: [], ends: [], benches: [], lamps: [[-109.4, -99, 180], [-113.6, -136.8, 0]], lines: [],
  goods: [['gas', -122.4, -87.4, 90, 6], ['gas', -122.8, -88, 90, 7], ['crates', -122.4, -103.4, 90, 12], ['crates', -121.4, -118.6, 90, 15], ['basket', -121.2, -120, 0, 8], ['basket', -121.3, -121, 0, 12], ['cistern', -110.2, -96.4, -90, 4], ['pot', -112.2, -106.4, 0, 14], ['pot', -114, -118, 0, 18], ['carton', -121.4, -126.4, 20, 5], ['crates', -120.4, -138.2, 90, 21], ['cart', -114.8, -140.6, 20, 9]],
  things: [['rice-jar', -121.8, -90.6, 0], ['rice-jar', -122.2, -91.6, 0], ['jute-sack', -121.6, -92.8, 20], ['hamper', -121.5, -124.4, 90], ['loading-basket', -116.2, -142.6, 0], ['back-basket', -120.6, -136.4, 0]], more: made, also: solids,
};
