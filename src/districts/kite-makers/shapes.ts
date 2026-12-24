// The shapes of the kite makers' street, hall, yard and flying ground, for a worker (src/zone/city/shapes.ts): made out of the list in plan.ts, and what only this part has (hall.ts).
import { quarter } from '../quarter';
import { also, more } from './hall';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter({ ...QUARTER, also, more });
