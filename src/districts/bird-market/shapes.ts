// The shapes of the bird market, for a worker (src/zone/city/shapes.ts): made out of the list in plan.ts, with the cages of cages.ts.
import { quarter } from '../quarter';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter(QUARTER);
