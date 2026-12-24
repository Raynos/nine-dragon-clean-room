// What one stands on and walks round up here, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { laneAlong } from '../../ground/feel';
import { FLIGHTS, UP, on, walk } from './plan';
import { ground } from './shapes';

export const floors = (): Solid[] => ground();
/** the five stairs are 1.2 m wide and stand askew to the grid: without this no two storeys were joined */
export const lanes = FLIGHTS.flatMap(({ n, x, y, z }) => { const d = walk(n); return laneAlong(on(d, x[0], z, y[0] - UP), on(d, x[1], z, y[1] - UP)); });
