// The shapes of the Foundry's homes, for a worker (src/zone/city/shapes.ts): made out of the list in plan.ts, with what yard.ts adds.
import { quarter } from '../quarter';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter(QUARTER);
