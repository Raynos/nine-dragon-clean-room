// The casting floor as a piece of the city: the ground and the pillars are the city's own; everything else is made in sand.ts.
import { at, type Quarter } from '../quarter';
import { own, solids } from './sand';
import { SAND, WAY, Y } from './where';

export const QUARTER: Quarter = {
  plan: { id: 'casting-floor', seed: 1177, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z], free: 1.3 })), yard: 4, fronts: [] },
  y: Y, ground: [], bare: [[at(SAND[0]), at(SAND[1]), SAND[2], SAND[3]]], rails: [], ends: [], benches: [], lamps: [], lines: [], goods: [], things: [], more: own, also: solids,
};
