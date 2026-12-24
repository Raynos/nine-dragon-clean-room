// The stair and its three terraces, for the floors that are felt ahead of time (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { solids } from './plan';

export const floors = (): Solid[] => solids();
