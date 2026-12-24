// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs).
import type { Solid } from '../../core/place';
import { solidsOf } from './plan';

export const floors = (): Solid[] => solidsOf();
