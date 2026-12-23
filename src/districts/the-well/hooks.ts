// An iron at The Well that the rule for the whole city does not find: over the rail at the terrace's near end, on the free side of the porters' hoist. Who is in a hurry
// takes the line, and who has time takes the hoist.
import type { Hook } from '../../zone/hooks';
import { AT, RAD, TERRACE, on } from './where';

const a = TERRACE.deg * RAD, [x, y, z] = on(TERRACE.deg, 34.2, TERRACE.y + 1.35, TERRACE.half + .35);
export const hooks: readonly Hook[] = [{ id: 'terrace', at: [AT.x + x, AT.y + y, AT.z + z], turn: Math.atan2(-Math.cos(a), Math.sin(a)) / RAD, floor: AT.y + TERRACE.y + .05, in: 1.5 }];
