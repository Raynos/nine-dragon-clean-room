// The scrap yard's shapes, for a worker (src/zone/city/shapes.ts). The crane and the press are in claw.ts.
import { quarter } from '../quarter';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter(QUARTER);
