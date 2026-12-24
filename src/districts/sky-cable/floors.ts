// The boards at both ends of the sky cable, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { ground } from './made';

export const floors = (): Solid[] => ground();
