// What Riverside lays down to walk on beside the city's own ground, and what stands in the way on it: for the enemies' floors and the arrow (src/zone/city/bake.ts). Without
// the flights to its two bridges the river had no way over for either, and the arrow pointed from the quay straight through the houses on the far bank.
import type { Solid } from '../../core/place';
import { solids } from './bar';
import { flight } from './bridges';
import { crossingSolids } from './crossing';
import { yardFloor } from './yard';

export const floors = (): Solid[] => [...solids(), ...yardFloor(), ...crossingSolids(), ...flight()].filter((b) => !b.edge);
