// For the enemies' ground (tools/zone/ways.mjs): the two stairs of the village are so narrow that some of their flights lie between two lines of the grid, and the arrow knew no way up;
// and the painted rock stands on the inner half of the plank path. The stair to the topmost planks is the village's own,
// all other floors are the city's.
import type { Solid } from '../../core/place';
import { laneAt } from '../../ground/feel';
import { rockSolids } from './rock';
import { STAIR } from './second';
import { upperSolids } from './upper';
import { LANDINGS, ROW, floorOf } from './where';

export const floors = (): Solid[] => [...rockSolids(), ...upperSolids().filter((b) => !b.edge)];
/** the flights to the third row and on to the topmost planks, from their landings' heights */
const ROWS = [-174.04, -175.29, -174.04, -175.61, -174.36, -175.99, -174.74, -176.36, -175.11] as const, RISE = 3.125;
export const lanes = [/* the row beside its first flight, between the stop and the houses: 1.1 m wide */ ...laneAt(-175.2, -129.5, -124, ROW, ROW), /* and the second row where it narrows between two houses */ ...[-174.68, -174.86].flatMap((x) => laneAt(x, -114, -111, floorOf(1), floorOf(1))), ...STAIR.flights.flatMap(({ x, y }) => laneAt(x, STAIR.turns.north, STAIR.turns.south, y, y + STAIR.turns.rise)), ...ROWS.flatMap((x, i) => laneAt(x, -129.3, -124.45, LANDINGS[0]!.y - RISE + i * RISE, LANDINGS[0]!.y + i * RISE))];
