// The spots of the night market that have a name (metres, zero where he lay after the fall; +x to the stair in the east, +z to the shops in the south).
// Every part takes them by name, so that they move with the place when it lies in the whole city.
import type { Mark } from '../../pages/one/types';
import { BEHIND, FRONT, HEARTHS, off } from './loud';
import { X, Z } from './parts';

const at = (x: number, z: number, facing: number): Mark => ({ at: { x, y: 0.05, z }, facing }), N = Math.PI, S = 0, E = Math.PI / 2, W = -Math.PI / 2;
export const SPOTS: Readonly<Record<string, Mark>> = {
  /** where he comes in: by the western wall, the whole aisle before him */ in: at(-3.6, -0.6, E),
  /** where he comes in by the stair from the square: his back to the grille, the aisle before him */ stair: at(11, 0.7, W),
  /** where mission 2 begins: at the end of the aisle, before the grille, seen from where he comes in */ 'm2-start': at(11.7, -0.5, E),
  /** the end of the passage in the east: the way to the wall and the station */ east: at(21, 10, W),
  /** the end of the passage in the west: down to the stair street */ west: at(-14.2, 0, E),
  /** before the counters: he stands here and looks at them */ noodles: at(9.3, 4.6, S), 'noodles-keeper': at(9.35, 6.5, N), tea: at(5.4, 6.4, S), 'tea-keeper': at(5.55, 8.9, N), /** before the stool on which something waits to be carried (at 3.2, 6.42; 0.42 m high) */ errand: at(3.2, 5.5, S), fish: at(0.3, 5.6, S), telephone: at(4.6, -3.45, N),
  /** room for somebody who has something to say, 1 m clear all round */ 'giver-west': at(-3.7, 4.1, E), 'giver-shops': at(8, 3.7, N), 'giver-lane': at(3.6, 10.6, E),
  /** the first gear, near the way in: he stands in the aisle, and the keeper behind his table */ trader: at(-3.5, 1.15, S), 'trader-keeper': at(-3.5, 3.3, N),
  /** the middle of a table to play at, in the corner by the light well: he comes from the north and sits on that side, the dealer has the rail behind him */ table: at(-3.55, 13.3, S),
  /** the gap in the northern row, out over the gorge */ 'view rail': at(12.2, -5.3, N),
  /** where he comes by the travel stop: the whole aisle before him, down to the kitchens at its end */ stop: at(7.6, -0.6, W),
  /** where the city's contracts are done (src/districts/night-market/zone.ts): the bills on the pillar, the ice under its sign, the goldfish, and the stalls whose scales are looked at */
  bills: at(3.2, 5, E), ice: at(4.5, -2.4, N), goldfish: at(-8.3, 9.7, N), 'scale-fish': at(0.4, 5.1, S), 'scale-fruit': at(6.9, 1.2, S), 'scale-greens': at(2.3, -2.4, N), 'scale-east': at(8.9, -2.4, N),
  /** where something lies hidden: 0.35 m behind him */ 'find ice': at(-4.05, -4.65, E), 'find lane': at(3.3, 11.8, E), 'find shops': at(5.75, 12.6, W), 'find passage': at(-12.4, 11.1, N), 'find wreck': at(1.75, -5.2, S), 'find corner': at(13.2, -4.95, W),
  /** before each of the five kitchens (loud.ts), and who cooks there: src/zone/open/food.ts sells its dish */
  ...Object.fromEntries(HEARTHS.flatMap(({ id, x, z, turn }): [string, Mark][] => { const front = off(x, z, turn, FRONT), back = off(x, z, turn, BEHIND), a = (turn * Math.PI) / 180; return [[id, at(X(front.x), Z(front.z), a + N)], [`${id}-keeper`, at(X(back.x), Z(back.z), a)]]; })),
};
