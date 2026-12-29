// For the enemies' ground (tools/zone/ways.mjs): the two stairs of the village are so narrow that some of their flights lie between two lines of the grid, and the arrow knew no way up;
// and the painted rock stands on the inner half of the plank path. The stair to the topmost planks is the village's own,
// all other floors are the city's.
import type { Solid } from '../../core/place';
import { laneAlong, laneAt } from '../../ground/feel';
import { rockSolids } from './rock';
import { STAIR } from './second';
import { upperSolids } from './upper';
import { LANDINGS, ROW, floorOf } from './where';

export const floors = (): Solid[] => [...rockSolids(), ...upperSolids().filter((b) => !b.edge)];
/** the flights to the third row and on to the topmost planks, from their landings' heights */
const ROWS = [-174.04, -175.29, -174.04, -175.61, -174.36, -175.99, -174.74, -176.36, -175.11] as const, RISE = 3.125;
export const lanes = [
  // The row beside its first flight, between the stop and the houses, is 1.1 m wide.
  ...laneAt(-175.2, -129.5, -124, ROW, ROW),
  // The three turns between the house fronts and the rails on the way to the basket.
  // At the last the middle of the walk is only 11 cm off the grid, but either grid line clips a side.
  ...laneAt(-174.7, -107, -106, ROW, ROW),
  ...laneAt(-175.2, -102, -101, ROW, ROW),
  ...laneAlong([-176.11, ROW, -95], [-176.11, ROW, -94]),
  // And the second row where it narrows between two houses.
  ...[-174.68, -174.86].flatMap((x) => laneAt(x, -114, -111, floorOf(1), floorOf(1))),
  // On the third row the bale ends at x −175.08 and the rail begins at −174.25.
  // Both half-metre lines clip the sides. Follow the daylight between them.
  ...laneAt(-174.67, -123, -119.5, floorOf(2), floorOf(2)),
  ...STAIR.flights.flatMap(({ x, y }) => laneAt(x, STAIR.turns.north, STAIR.turns.south, y, y + STAIR.turns.rise)),
  ...ROWS.flatMap((x, i) => laneAt(x, -129.3, -124.45, LANDINGS[0]!.y - RISE + i * RISE, LANDINGS[0]!.y + i * RISE)),
];
