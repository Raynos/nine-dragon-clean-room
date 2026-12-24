// The shapes of the swallow walk, for a worker (src/zone/city/shapes.ts): made out of the list in plan.ts, with the flock and the steps of flock.ts.
import { quarter } from '../quarter';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter(QUARTER);
