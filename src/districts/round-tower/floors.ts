// What stands on the round tower's upper galleries, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts). The galleries and the stair are the city's.
import type { Solid } from '../../core/place';
import { ground } from './shapes';

export const floors = (): Solid[] => ground().filter((q) => !q.edge);
