// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs): the railings of ours, the fish woman's crates and the cats' boxes.
import type { Solid } from '../../core/place';
import { homeSolids } from './home';
import { solids } from './plan';

export const floors = (): Solid[] => [...solids().filter((b) => !b.edge), ...homeSolids()];
