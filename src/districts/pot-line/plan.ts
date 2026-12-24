// The pot line as a piece of the city: the ground, the walls and the pillars are the city's own; everything else is made in made.ts.
import type { Quarter } from '../quarter';
import { made, solids } from './made';
import { LANE, WAY, Y } from './where';

export const QUARTER: Quarter = {
  plan: { id: 'pot-line', seed: 2203, bare: true, way: [...LANE, ...WAY].map(([x, z]) => ({ at: [x, Y, z], free: 1 })), yard: 4, fronts: [] },
  y: Y, ground: [], rails: [], ends: [], benches: [], lamps: [], lines: [], goods: [], things: [], more: made, also: solids,
};
