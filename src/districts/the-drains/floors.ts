// What he stands on down here and what is in his way, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { ground } from './shapes';

export const floors = (): Solid[] => ground();
