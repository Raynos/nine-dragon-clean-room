// The ground of the dam gardens and what stands on it, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { ground } from './shapes';

/** (the unseen edges over the railing hold nobody but him) */
export const floors = (): Solid[] => ground().filter((q) => !q.edge);
