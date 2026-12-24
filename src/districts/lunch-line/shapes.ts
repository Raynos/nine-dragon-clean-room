// The lunch line's shapes, for a worker (src/zone/city/shapes.ts). What moves is in moving.ts.
import { quarter } from '../quarter';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter(QUARTER);
