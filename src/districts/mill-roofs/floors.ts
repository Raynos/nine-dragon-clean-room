// What he stands on up here and what is in his way, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { laneAt } from '../../ground/feel';
import { flights, ground } from './shapes';

export const floors = (): Solid[] => ground();
/** the iron stair down to the lofts is too narrow for the grid */
export const lanes = flights().flatMap(({ a, b }) => laneAt(a[0], a[2], b[2], a[1], b[1]));
