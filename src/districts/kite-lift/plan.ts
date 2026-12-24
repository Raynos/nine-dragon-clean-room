// The terrace at the upper end of the washers' lift: boards hung before the street's south end, with washing, pots and two benches, and the whole city below it. Made out of this list (../quarter.ts).
import type { V3 } from '../../look/parts/shape';
import { at, type Quarter } from '../quarter';
import { GATE, HEAD, HIGH, STREET_END, TERRACE } from './where';

export const Y = HIGH; const { x0, x1, z0, z1 } = TERRACE, [end0, end1] = STREET_END;
export const BENCHES: Quarter['benches'] = [[180.6, -86.6, 0], [164.4, -92.6, -90]];
const way = ([[178.4, -97.6, 2.5], [177, -92, 3], [HEAD.x, -88, 1.6]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
export const QUARTER: Quarter = {
  plan: { id: 'kite-lift', seed: 2121, bare: true, way, yard: 3, fronts: [] }, y: Y, ground: [[at(x0), at(x1), z0, z1]], ends: [], benches: BENCHES,
  rails: [[x0, z1, x0, z0], [x1, z1, HEAD.x + GATE, z1], [HEAD.x - GATE, z1, x0, z1], [x1, z0, x1, z1], [x0, z0, end0, z0], [end1, z0, x1, z0]],
  lamps: [[163.5, -96.8, 90], [185.5, -91, -90], [174.4, -85.9, 180]], lines: [[164, -86.2, 164, -97.6, 3.1]],
  goods: [['pot', 163.7, -87, 0, 61], ['pot', 163.7, -88.1, 0, 66], ['pot', 163.7, -89.2, 0, 70], ['pot', 163.7, -90.2, 0, 74], ['pot', 185.3, -87.2, 0, 79], ['pot', 185.3, -88.4, 0, 83], ['pot', 185.3, -94.6, 0, 87], ['pot', 185.3, -95.8, 0, 90], ['basket', 183.4, -93.4, 0, 16], ['crates', 184.6, -97.4, 0, 15]],
  things: [['loading-basket', 167.4, -96.6, 20], ['hamper', 166, -96.9, 90], ['back-basket', 173.6, -97.4, 0], ['rice-tub', 183.6, -92, 0], ['loading-basket', 176.9, -86.5, 95]],
};
