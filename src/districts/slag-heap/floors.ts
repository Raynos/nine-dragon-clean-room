// What stands at the slag heap, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts). The ground under the cinders is the city's.
import type { Solid } from '../../core/place';
import { ground } from './shapes';

export const floors = (): Solid[] => ground().filter((q) => !q.edge);
