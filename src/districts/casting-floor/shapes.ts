// The casting floor's shapes, for a worker (src/zone/city/shapes.ts). The iron that runs is in flow.ts.
import { quarter } from '../quarter';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter(QUARTER);
