// An iron at The Well that the rule for the whole city does not find: at the terrace's near end, on the houses' side: beside the porters' hoist, whose cradle is in the way of everything further out. Who is in a hurry
// takes the line, and who has time takes the hoist.
import type { Hook } from '../../zone/hooks';
import { AT, RAD, TERRACE, on } from './where';

const a = TERRACE.deg * RAD, [x, y, z] = on(TERRACE.deg, 38, TERRACE.y + 1.6, TERRACE.half + .1);
export const hooks: readonly Hook[] = [{ id: 'terrace', at: [AT.x + x, AT.y + y, AT.z + z], turn: Math.atan2(-Math.cos(a), Math.sin(a)) / RAD, floor: AT.y + TERRACE.y + .05, in: 1.5 }];
