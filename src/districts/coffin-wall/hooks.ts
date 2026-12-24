// The iron at the lookout's edge over the square before the coffin makers' hall.
import type { Hook } from '../../zone/hooks';
import { LOOKOUT } from './hall';

export const IRON = 'makers-lookout';
export const hooks: readonly Hook[] = [{ id: IRON, at: [LOOKOUT.x - LOOKOUT.half - .1, LOOKOUT.y + 1.35, LOOKOUT.z], turn: 90, floor: LOOKOUT.y, in: 1.3 }];
