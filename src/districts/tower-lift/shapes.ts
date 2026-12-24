// The shapes of the lift and the winding stair, for a worker (src/zone/city/shapes.ts). What moves of the lift is in ride.ts.
import { quarter } from '../quarter';
import { also, more } from './made';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter({ ...QUARTER, also, more });
