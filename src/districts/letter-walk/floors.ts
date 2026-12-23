// The letter walk's own terrace and what stands on it, for the floors that are felt ahead of time (src/zone/city/bake.ts): the city has a ledge of 1.2 m there.
import type { Solid } from '../../core/place';
import { solids } from './plan';

/** (the unseen edges over the railings hold nobody but him) */
export const floors = (): Solid[] => solids().filter((q) => !q.edge);
