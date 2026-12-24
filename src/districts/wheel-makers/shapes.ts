// The shapes of the wheel makers' street for a worker (src/zone/city/shapes.ts): made out of the list in plan.ts, and the houses, stairs and roofs that only this part has (rooms.ts).
import { quarter } from '../quarter';
import { QUARTER } from './plan';
import { more, solids } from './rooms';

export const { edge, stood, ground, shapes } = quarter({ ...QUARTER, also: solids, more });
