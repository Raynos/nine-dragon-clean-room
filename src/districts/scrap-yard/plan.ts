// The scrap yard as a piece of the city: the tower, its ground and its stair are the city's own; everything else is made in yard.ts.
import { at, type Quarter } from '../quarter';
import { SLAB, WAY, Y } from './where';
import { own, solids } from './yard';

export const QUARTER: Quarter = {
  plan: { id: 'scrap-yard', seed: 1188, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z], free: 1.3 })), yard: 4, fronts: [] },
  y: Y, ground: [], bare: [[at(SLAB[0]), at(SLAB[1]), SLAB[2], SLAB[3]]], rails: [], ends: [], benches: [], lamps: [], lines: [], goods: [], things: [], more: own, also: solids,
};
