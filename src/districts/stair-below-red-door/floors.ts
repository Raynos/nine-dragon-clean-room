// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs): the railings of ours.
import type { Solid } from '../../core/place';
import { footSolids } from './foot';
import { bellPosts } from './galleries';
import { solids } from './plan';

export const floors = (): Solid[] => [...solids().filter((b) => !b.edge), ...footSolids(), ...bellPosts()];
