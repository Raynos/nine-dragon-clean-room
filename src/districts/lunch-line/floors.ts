// What stands in the lunch line's yard, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts). The ground is the city's own.
import type { Solid } from '../../core/place';
import { ground } from './shapes';

export const floors = (): Solid[] => ground().filter((q) => !q.edge);
