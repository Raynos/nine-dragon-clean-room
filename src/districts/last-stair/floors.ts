// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs): the bridge, the fence and the railings.
import type { Solid } from '../../core/place';
import { solids } from './plan';

export const floors = (): Solid[] => solids().filter((b) => !b.edge);
