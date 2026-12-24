// The shapes of the north road on the eastern cliff, for a worker (src/zone/city/shapes.ts): made out of the list in plan.ts, with the paving and the floors of ../north-road/road.ts.
import { onRoad } from '../north-road/made';
import { HALF } from '../north-road/road';
import { QUARTER, WALL } from './plan';
import { M } from './where';

export const { edge, stood, ground, shapes } = onRoad(QUARTER, M, HALF, WALL);
