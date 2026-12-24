// The pot line's shapes, for a worker (src/zone/city/shapes.ts). The train is in train.ts.
import { quarter } from '../quarter';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter(QUARTER);
