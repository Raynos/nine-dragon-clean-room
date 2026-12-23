// What of Station Road's own stands in an enemy's way or bears him, for the walking floors that are felt out ahead (src/zone/city/bake.ts): all of it but the
// unseen edges over the railing, which hold only him.
import type { Solid } from '../../core/place';
import { shapes } from './shapes';

export const floors = (): Solid[] => shapes({ phone: false }).ground.solids.filter((q) => !(q as Solid).edge) as Solid[];
