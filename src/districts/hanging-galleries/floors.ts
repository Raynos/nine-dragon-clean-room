// What one stands on and walks round up here, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { ground } from './shapes';

export const floors = (): Solid[] => ground();
