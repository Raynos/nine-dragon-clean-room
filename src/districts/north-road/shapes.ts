// The shapes of the north road on the western cliff, for a worker (src/zone/city/shapes.ts): made out of the list in plan.ts, with the paving and the floors of road.ts.
import { onRoad } from './made';
import { QUARTER, WALL } from './plan';
import { HALF } from './road';
import { M } from './where';

export const { edge, stood, ground, shapes } = onRoad(QUARTER, M, HALF, WALL);
