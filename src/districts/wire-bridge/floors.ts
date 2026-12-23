// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs): the deck, its railings, and what stands on the balcony.
import type { Solid } from '../../core/place';
import { solids } from './plan';

export const floors = (): Solid[] => solids().filter((b) => !b.edge);
