// What he stands on here and what is in his way, for the enemies' ground (tools/zone/ways.mjs).
import type { Solid } from '../../core/place';
import { stood } from './things';
import { streetSolids } from './shapes';

export const floors = (): Solid[] => [...streetSolids(), ...stood()].filter((b) => !b.edge);
