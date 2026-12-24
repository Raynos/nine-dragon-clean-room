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
export const lanes = [/* round the corner between two houses of the second row, where the grid's lines lie in the wall and over the edge */ ...[-174.74, -174.76].flatMap((x) => laneAt(x, -112.6, -112.4, floorOf(1), floorOf(1))), /* the row beside its first flight, between the stop and the houses: 1.1 m wide */ ...laneAt(-175.2, -129.5, -124, ROW, ROW), ...STAIR.flights.flatMap(({ x, y }) => laneAt(x, STAIR.turns.north, STAIR.turns.south, y, y + STAIR.turns.rise)), ...ROWS.flatMap((x, i) => laneAt(x, -129.3, -124.45, LANDINGS[0]!.y - RISE + i * RISE, LANDINGS[0]!.y + i * RISE))];
