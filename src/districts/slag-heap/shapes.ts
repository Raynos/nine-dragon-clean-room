// The slag heap's shapes, for a worker (src/zone/city/shapes.ts). What moves is in pour.ts.
import { quarter } from '../quarter';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter(QUARTER);
