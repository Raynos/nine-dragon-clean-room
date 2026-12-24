// What stands in the bell makers' round, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts). The ground itself is the city's.
import type { Solid } from '../../core/place';
import { ground } from './shapes';

export const floors = (): Solid[] => ground().filter((q) => !q.edge);
