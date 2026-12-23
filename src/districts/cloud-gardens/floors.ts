// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs): the gardeners' stair, which is the garden's own. All else is the city's.
import type { Solid } from '../../core/place';
import { laneAt } from '../../ground/feel';
import { climbSolids, FLIGHTS } from './climb';

const THICK = .5;
/** Two things differ from what he stands on, so that every step is felt: the landings end on a line of the grid, just where the flights begin, and reach a hand's breadth over the flight's end here;
 *  and the flights are thick underneath, or the lane's floor under their lowest steps would count as well */
export const floors = (): Solid[] => climbSolids().filter((b) => !b.edge).map((b) => {
  if (b.tone !== 'floor') return b; if (!b.rot) return { ...b, hz: b.hz + .08 };
  const a = 2 * Math.atan2(b.rot.x, b.rot.w), down = THICK / 2 - b.hy; return { ...b, hy: THICK / 2, y: b.y - Math.cos(a) * down, z: b.z - Math.sin(a) * down };
});
/** beside the arcades' long lintel, which leans over the inner flight, he goes on its outer half */
export const lanes = FLIGHTS.slice(1, 2).flatMap(({ x, from, to, y0, y1 }) => laneAt(x - .15, from, to, y0, y1));
