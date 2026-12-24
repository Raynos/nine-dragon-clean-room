// What stands on the casting floor, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts). The ground under the sand and the pillars are the city's.
import type { Solid } from '../../core/place';
import { ground } from './shapes';

export const floors = (): Solid[] => ground().filter((q) => !q.edge);
