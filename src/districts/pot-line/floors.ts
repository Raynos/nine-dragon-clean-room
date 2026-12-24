// What stands on the pot line, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts). The ground is the city's own; the train comes and goes and is not among it.
import type { Solid } from '../../core/place';
import { ground } from './shapes';

export const floors = (): Solid[] => ground().filter((q) => !q.edge);
