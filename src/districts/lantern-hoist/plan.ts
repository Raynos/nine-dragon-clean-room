// The bridge at the round tower's top, its platform and the boards at the Lantern Terrace as a piece of the city: their ground is the city's own but for the sill and the boards; the rest is made in made.ts.
import type { V3 } from '../../look/parts/shape';
import type { Quarter } from '../quarter';
import { own, solids } from './made';
import { FOOT, over, Y } from './where';

export const QUARTER: Quarter = {
  plan: { id: 'lantern-hoist', seed: 1864, bare: true, way: [...[-26, -21, -14, -7, 0, 7, 14, 21].map((x) => { const [a, c] = over(x, 0); return { at: [a, Y, c] as V3, free: 1.6 }; }), { at: [FOOT.x - 2.6, Y, FOOT.z] as V3, free: 1.2 }], yard: 3, fronts: [] },
  y: Y, ground: [], bare: [], rails: [], ends: [], benches: [], lamps: [], lines: [], goods: [], things: [], more: own, also: solids,
};
