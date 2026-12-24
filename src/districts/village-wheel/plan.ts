// The planks before the village's wheel: what stands on them. Made out of this list (../quarter.ts); the wheel, its rails and the shed are in made.ts.
import type { V3 } from '../../look/parts/shape';
import { at, type Quarter } from '../quarter';
import { also, more } from './made';
import { DECK, HIGH } from './where';

export const Y = HIGH; const { x0, x1, z0, z1 } = DECK;
export const BENCHES: Quarter['benches'] = [[-179.6, -94.5, 0], [-187.9, -93.6, 0]];
const way = ([[-189.6, -88.4, 2], [-184, -89, 2.4], [-177.4, -91, 1.6]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
export const QUARTER: Quarter = {
  plan: { id: 'village-wheel', seed: 1667, bare: true, way, yard: 3, fronts: [] }, y: Y, ground: [], bare: [[at(x0), at(x1), z0, z1]], rails: [], ends: [], benches: BENCHES, lamps: [],
  lines: [[-180.6, -94.1, -185.6, -93, 3], [-180.6, -87.9, -189.4, -87.3, 3.2]],
  goods: [/* (all a metre and more off the rails: beside one he ran up them and over) */ ['basket', -184.2, -93.2, 0, 16], ['crates', -185.9, -87.6, 180, 15], ['pot', -179.6, -93.7, 0, 61], ['pot', -184.9, -94.3, 0, 66]],
  things: [['rope-coils', -186.4, -93.6, 20], ['rope-coils', -189.3, -93.9, 80], ['sling-stand', -188.3, -87.2, 180], ['jute-sack', -179.2, -87.3, 30], ['jute-sack', -178.6, -87.2, 80]],
  more, also,
};
