// The two ways up out of the round hall have no houses and no paving of their own: all that stands is in made.ts. This is the empty street it is hung on (../quarter.ts).
import type { V3 } from '../../look/parts/shape';
import type { Quarter } from '../quarter';
import { RIM, WAY, on } from './where';

const p = (deg: number, r: number): V3 => { const [x, z] = on(deg, r); return [x, RIM, z]; };
export const QUARTER: Quarter = { plan: { id: 'tower-lift', seed: 1400, bare: true, way: [{ at: p(WAY[0].deg, 16), free: 3 }, { at: p(WAY[1].deg, 28), free: 3 }, { at: p(WAY[1].deg, 50), free: 3 }], fronts: [] }, y: RIM, ground: [], rails: [], ends: [], lamps: [], lines: [], goods: [], benches: [], things: [] };
