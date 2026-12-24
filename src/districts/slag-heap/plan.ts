// The slag heap as a piece of the city: the ground under it and the houses round it are the city's own; everything else is made in yard.ts.
import { at, type Quarter } from '../quarter';
import { CINDERS, WAY, Y } from './where';
import { own, solids } from './yard';

export const QUARTER: Quarter = {
  plan: { id: 'slag-heap', seed: 1166, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z], free: 1.3 })), yard: 4, fronts: [] },
  y: Y, ground: [], bare: CINDERS.map(([x0, x1, z0, z1]) => [at(x0), at(x1), z0, z1] as const), rails: [], ends: [], benches: [], lamps: [], lines: [], goods: [], things: [], more: own, also: solids,
};
