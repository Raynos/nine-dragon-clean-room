// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs): the grating with the landings round the two fan houses, and the railings. Without it the arrow
// knew the city's bare ledge alone, that ends at the first fan house, and pointed through the tower.
import type { Solid } from '../../core/place';
import { solids } from './plan';

export const floors = (): Solid[] => solids().filter((b) => !b.edge);
