// What of Goodnight Bridge stands in an enemy's way, for the walking floors that are felt ahead of time (src/zone/city/bake.ts): railings, fins, flats, boards and
// the furniture of oak. The unseen edges are not here: they hold only him. Nor is balsa, which breaks, nor the nets.
import type { Solid } from '../../core/place';
import { oak } from './furniture';
import { solidsOf, stops } from './shapes';

export const floors = (): Solid[] => [...solidsOf().map(stops), ...oak()];
