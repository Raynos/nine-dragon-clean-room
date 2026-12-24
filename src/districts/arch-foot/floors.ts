// The yard's two stairs, its store and its crates, for the floors the enemies and the arrow go by, which are felt ahead of time (src/zone/city/bake.ts). Without them the way up to the public stair broke off at the
// back stair's foot, and the arrow led nobody out of the yard again (24 December 2026).
import type { Solid } from '../../core/place';
import { solids } from './shapes';

/** (the unseen edges over the rims hold nobody but him) */
export const floors = (): Solid[] => solids().filter((q) => !q.edge);
