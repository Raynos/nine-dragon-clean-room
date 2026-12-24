// The shapes of the rooms under the last roof, for a worker (src/zone/city/shapes.ts). What moves of them is in moving.ts.
import { quarter, type Quarter } from '../quarter';
import { more, plank, solids } from './rooms';
import { FLOORS, x, z } from './where';

/** (the kit's list has nothing on it: every room is made in rooms.ts) */
export const QUARTER: Quarter = { plan: { id: 'last-roof', seed: 2390, bare: true, way: [{ at: [x(13), FLOORS[0], z(1)], free: 1.4 }, { at: [x(13), FLOORS[0], z(6)], free: 1.4 }], yard: 3, fronts: [] }, y: FLOORS[0], ground: [], ends: [], rails: [], lamps: [], lines: [], goods: [], benches: [], things: [], also: () => [...solids(), ...plank()], more };
export const { edge, stood, ground, shapes } = quarter(QUARTER);
