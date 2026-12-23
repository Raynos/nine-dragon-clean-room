// What of the rolling street's own stands in an enemy's way or bears him, for the walking floors that are felt out ahead (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { solidsOf } from './shapes';
import { stops } from '../foundry/shapes';

export const floors = (): Solid[] => solidsOf().map(stops);
