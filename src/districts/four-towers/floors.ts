// What of the towers' own stands in an enemy's way: railings, hedges, columns, the lane's walls (src/zone/city/bake.ts feels the walking floors with them).
import type { Solid } from '../../core/place';
import { solidsOf, stops } from './shapes';

export const floors = (): Solid[] => solidsOf().map(stops);
