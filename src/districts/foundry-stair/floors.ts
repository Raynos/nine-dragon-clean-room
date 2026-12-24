// What is ours at the foot of the porters' stair, for the enemies' ground (tools/zone/ways.mjs). The flights, the terraces and the valley's floor are the city's own.
import type { Solid } from '../../core/place';
import { ground } from './shapes';

/** (the unseen edges over the fences hold nobody but him) */
export const floors = (): Solid[] => ground().filter((q) => !q.edge);
