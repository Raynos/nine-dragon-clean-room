// The two ways up out of the round hall have no houses and no paving of their own: all that stands is in made.ts. This is the empty street it is hung on (../quarter.ts).
import type { V3 } from '../../look/parts/shape';
import type { Quarter } from '../quarter';
import { RIM, WAY, on } from './where';

const p = (deg: number, r: number): V3 => { const [x, z] = on(deg, r); return [x, RIM, z]; };
/** on the rim beside the way to the gate, for whoever has the three hundred steps behind him: a soup stall with its gas and its crates, and across from it a bench and what waits to be carried down */
const GOODS: Quarter['goods'] = [['stall', ...on(-150.5, 33.4), -60, 31], ['gas', ...on(-154.6, 34), -60, 3], ['crates', ...on(-146.6, 35.4), -40, 61], ['pot', ...on(-155, 31), 0, 47], ['crates', ...on(-129.6, 36), 130, 65], ['basket', ...on(-128.4, 34.4), 0, 12], ['carton', ...on(-130.4, 33.8), 20, 5]];
export const QUARTER: Quarter = { plan: { id: 'tower-lift', seed: 1400, bare: true, way: [{ at: p(WAY[0].deg, 16), free: 3 }, { at: p(WAY[1].deg, 28), free: 3 }, { at: p(WAY[1].deg, 50), free: 3 }], fronts: [] }, y: RIM, ground: [], rails: [], ends: [], lamps: [], lines: [], goods: GOODS, benches: [[...on(-133, 36.4), 137]], things: [] };
