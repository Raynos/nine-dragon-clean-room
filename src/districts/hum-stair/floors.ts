// What he and the gangs stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs): the iron steps up to Hum Street, and the railings.
import type { Solid } from '../../core/place';
import { climbSolids, EDGES } from './plan';

export const floors = (): Solid[] => [...EDGES.solids(), ...climbSolids()].filter((b) => !b.edge);
