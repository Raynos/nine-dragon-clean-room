// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs): the gardeners' stair, which is the garden's own. All else is the city's.
import type { Solid } from '../../core/place';
import { laneAt } from '../../ground/feel';
import { felt } from '../../zone/city/railing';
import { climbSolids, FLIGHTS } from './climb';

/** The landings end on a line of the grid, just where the flights begin, so that no floor was felt there: here they reach a hand's breadth over the flight's end */
export const floors = (): Solid[] => felt(climbSolids()).map((b) => (b.tone === 'floor' && !b.rot ? { ...b, hz: b.hz + .08 } : b));
/** beside the arcades' long lintel, which leans over the inner flight, he goes on its outer half */
export const lanes = FLIGHTS.slice(1, 2).flatMap(({ x, from, to, y0, y1 }) => laneAt(x - .15, from, to, y0, y1));
