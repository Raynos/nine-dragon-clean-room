// The shapes of the mask yard, for a worker (src/zone/city/shapes.ts): made out of the list in plan.ts, with the stage and the masks of stage.ts.
import { quarter } from '../quarter';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter(QUARTER);
