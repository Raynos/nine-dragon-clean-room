// The shapes of the shadow players' yards, for a worker (src/zone/city/shapes.ts): all of it is made out of the list in plan.ts.
import { quarter } from '../quarter';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter(QUARTER);
