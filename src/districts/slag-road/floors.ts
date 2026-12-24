// What stands on the slag road, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts). The ground itself is the city's.
import type { Solid } from '../../core/place';
import type { Lane } from '../../ground/feel';
import { ground } from './shapes';

export const floors = (): Solid[] => ground().filter((q) => !q.edge);
/** the platform's corner beside the steps, half a metre wide at its neck: two columns are felt a little further in, or the way breaks there */
export const lanes: readonly Lane[] = ([[-95, 86, .24, 0], [-94.5, 85.5, 0, .24]] as const).map(([x, z, dx, dz]) => ({ min: { x: x - .01, y: 64.7, z: z - .01 }, max: { x: x + .01, y: 65.4, z: z + .01 }, dx, dz }));
