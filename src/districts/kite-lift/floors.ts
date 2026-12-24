// The ground of the terrace and of the landing at the road, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { ground } from './shapes';

/** (the unseen edges over the railings hold nobody but him) */
export const floors = (): Solid[] => ground().filter((q) => !q.edge);
