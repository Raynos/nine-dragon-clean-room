// The floating market: the quays round the dug yard, what stands on them, and the lamps. City metres.
import type { V3 } from '../../look/parts/shape';
import type { StreetPlan } from '../../look/street/plan';
import { at, lineOf, type Piece, type Quarter } from '../quarter';
import { also, drawn } from './make';
import { BASIN, CANAL, Y } from './where';

const way = ([[-36.6, -77, 2], [-28, -76.6, 3], [-19.8, -78, 1.6]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PLAN: StreetPlan = { id: 'floating-market', seed: 6417, bare: true, way, yard: 3, fronts: [] };
/** the round tower's foot, which the northern quay runs along */ const tower = lineOf([[8, BASIN.z0], [8, -107.4], [-8.9, -107.7], [-17.2, -111.3]]);
const GROUND: readonly Piece[] = [
  // the southern side: from Riverside's landing between canal and houses, and on along the basin
  [at(-38.3), at(CANAL.x1), CANAL.z1, -77.4], [at(-38.3), at(-20.3), -77.4, -74], [at(-31.3), at(-20.3), -74, -71.2], [at(CANAL.x1), at(BASIN.x1), BASIN.z1, -76.9],
  // the northern one: the landing of the fish, the dry way along the pumps' hall, and the quay at the round tower
  [at(-38.2), at(-19.2), -89.6, CANAL.z0], [at(-20.65), at(-19.1), BASIN.z0, -89.6], [at(-20.65), tower, -111.3, BASIN.z0], [at(BASIN.x1), at(8), BASIN.z0, -95.5],
  // and the eastern bank, up to the shadow players' fence
  [at(BASIN.x1), at(3.4), -95.5, -76.9],
];
const LAMPS: Quarter['lamps'] = [[-27.4, -78.4, 0], [-21.4, -86, 180], [-20.4, -107.6, 90], [5.4, -104.6, 180]];
const LINES: Quarter['lines'] = [[-37.4, -75, -31.5, -78.4, 3.2], [-30.8, -72, -24, -78.3, 3.3], [-33, -89.4, -27.6, -85.6, 3], [-20.5, -100.2, -15.5, -100.2, 3.1]];
const GOODS: Quarter['goods'] = [
  ['stall', -33.4, -74.4, 180, 171], ['stall', -28.6, -71.6, 180, 176], ['stall', -25.2, -71.6, 180, 178], ['stall', -29.6, -89.2, 0, 183], ['stall', -25.8, -89.2, 0, 187], ['crates', -22.4, -88.8, 0, 5], ['basket', -23.4, -88.6, 0, 6],
  ['basket', -21.4, -73, 0, 11], ['pot', -31, -73.4, 0, 14], ['gas', -31.8, -89, 0, 3], ['crates', 6.9, -97, -90, 8], ['carton', 6.6, -98.2, 20, 2],
];
export const BENCHES: Quarter['benches'] = [[-14.2, -77.5, 180], [-25.4, -85.8, 0], [-4, -107, 0]];
const THINGS: Quarter['things'] = [['hamper', -32, -88.9, 0], ['loading-basket', -21.2, -74, 20], ['rice-jar', -22.6, -71.9, 0], ['jute-sack', -9.4, -77.1, 0], ['back-basket', -36.8, -88.8, 0], ['hamper', 7.1, -104, 90], ['loading-basket', 6.8, -103, 40]];
export const QUARTER: Quarter = { plan: PLAN, y: Y, ground: GROUND, rails: [], ends: [], lamps: LAMPS, lines: LINES, goods: GOODS, benches: BENCHES, things: THINGS, more: drawn, also };
