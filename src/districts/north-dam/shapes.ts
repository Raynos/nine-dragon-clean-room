// The shapes of the dam, for a worker (src/zone/city/shapes.ts): made out of the list in plan.ts, with the paving and the floors of ../north-road/road.ts.
import { onRoad } from '../north-road/made';
import { DAM } from '../north-road/road';
import { QUARTER, WALL } from './plan';
import { M } from './where';

export const { edge, stood, ground, shapes } = onRoad(QUARTER, M, DAM, WALL);
