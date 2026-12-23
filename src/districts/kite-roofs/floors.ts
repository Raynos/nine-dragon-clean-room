// What of the Kite Roofs is in the way of whoever walks there, for the floors that are felt ahead of time (src/zone/city/bake.ts): boards from roof to
// roof, lofts, tanks, the maker's bench, the gang's table.
import type { Solid } from '../../core/place';
import { ridgeSolids } from './ridge';
import { riggersSolids } from './riggers';
import { solidsOf } from './solid';
import { bodies } from './things';

export const floors = (): Solid[] => [...solidsOf(), ...bodies(), ...ridgeSolids(), ...riggersSolids()];
