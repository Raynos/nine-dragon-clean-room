// The shapes of the washers' lift and its terrace, for a worker (src/zone/city/shapes.ts). What moves of it is in ride.ts.
import { quarter } from '../quarter';
import { also, more } from './made';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter({ ...QUARTER, also, more });
