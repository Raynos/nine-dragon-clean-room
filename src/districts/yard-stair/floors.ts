// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs)
import type { Solid } from '../../core/place';
import { felt } from '../../zone/city/railing';
import { solids } from './plan';

export const floors = (): Solid[] => felt(solids());
