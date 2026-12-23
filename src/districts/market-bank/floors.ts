// What he stands on here and what is in his way, for the enemies' ground (tools/zone/ways.mjs).
import type { Solid } from '../../core/place';
import { bankSolids } from './shapes';

export const floors = (): Solid[] => bankSolids().filter((b) => !b.edge);
