// The iron at the ledge on the bridges' pier, over the northern square of the stone cutters' street.
import type { Hook } from '../../zone/hooks';
import { LEDGE } from './where';

export const IRON = 'cutters-ledge';
export const hooks: readonly Hook[] = [{ id: IRON, at: [LEDGE.x, LEDGE.y + 1.35, LEDGE.z0 - .1], turn: 0, floor: LEDGE.y, in: 1.2 }];
