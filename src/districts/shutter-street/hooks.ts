// The iron at the edge of the roof over the western stalls: the hidden climb of the district (card.ts, `climb`).
import type { Hook } from '../../zone/hooks';
import { ROOF } from './plan';

export const IRON = 'shut-roof';
export const hooks: readonly Hook[] = [{ id: IRON, at: [ROOF.x1 + .1, ROOF.y + 1.35, 185], turn: -90, floor: ROOF.y, in: 1.7 }];
