// What is ours on Rope Street and the stair to it, for the enemies' ground (tools/zone/ways.mjs). The flights and the higher terraces are the city's own.
import type { Solid } from '../../core/place';
import { ground } from './shapes';

/** (the unseen edges over the railings hold nobody but him) */
export const floors = (): Solid[] => ground().filter((q) => !q.edge);
