// The round tower's upper galleries as a piece of the city: the tower is the city's own; the rest is made in made.ts and hangs in plumb.ts.
import type { V3 } from '../../look/parts/shape';
import type { Quarter } from '../quarter';
import { own, solids } from './made';
import { on, Y } from './where';

export const QUARTER: Quarter = {
  plan: { id: 'round-tower', seed: 1642, bare: true, way: Array.from({ length: 25 }, (_, i) => { const { x, y, z } = on(i * 15, 23, Y); return { at: [x, y, z] as V3, free: 1.4 }; }), yard: 3, fronts: [] },
  y: Y, ground: [], bare: [], rails: [], ends: [], benches: [], lamps: [], lines: [], goods: [], things: [], more: own, also: solids,
};
