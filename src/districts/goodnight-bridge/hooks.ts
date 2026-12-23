// The irons of Goodnight Bridge: up from the gap to the low home's roof, from where one sees over the railing and down into the gorge.
import type { Hook } from '../../zone/hooks';
import { HOMES, MID, WEST } from './where';

const low = HOMES[0]!;
export const hooks: readonly Hook[] = [{ id: 'low-roof', at: [low.x1 + .3, low.top + 1.35, MID + 6.4], turn: WEST + 360, floor: low.top, in: 1.5 }];
