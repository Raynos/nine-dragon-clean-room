// What stands about at the eastern end. On the deck: where the lanterns are made and painted. `up` for what stands on the rock below: ROCK.
import type { Hand } from '../goodnight-bridge/hands';
import { DECK } from '../goodnight-bridge/where';
import { LOW } from './where';

const N = 180, E = 90, W = -90; export const ROCK = LOW - DECK - .015;
/** the lantern makers' table, on the square's side of the last house in the north */
export const TABLE = { x: 151.9, q: -8.1 } as const;
export const PUT: readonly Hand[] = [
  ['joiner-trestles', TABLE.x, TABLE.q, 0], ['paint-pots', TABLE.x + 1.6, TABLE.q + .3, 40], ['red-stool', TABLE.x - .6, TABLE.q + 1.05, 0], ['costume-chest', 154.9, -8.9, 0], ['rope-coils', 156.2, -8.8, 30],
  ['tea-cart', 146.2, 4.6, N], ['round-table', 147.9, 6.8, 0], ['stool', 147.1, 6.8, 0], ['stool', 148.7, 6.8, 0],
  // at people's doors
  ['kumquat-pot', 118, 2.92, 0], ['bicycle', 121.4, 2.95, 0], ['camellia-pot', 125.6, 2.9, 0], ['cane-chair', 138.6, 2.86, N], ['carry-basket', 141.6, 2.9, 0], ['camellia-pot', 127.2, -2.92, 0], ['cane-chair', 129.4, -2.86, 6], ['kumquat-pot', 144.3, -2.92, 0], ['costume-chest', 114.6, -2.96, 0], ['red-stool', 113.5, -3, 20],
  // on the rock: balls and coats lie where the players have dropped them, and two chairs watch
  ['cane-chair', 164.2, -30.4, 118, ROCK], ['cane-chair', 164.7, -31.5, 112, ROCK], ['buckets', 163.7, -32.6, 0, ROCK], ['bicycle', 183.2, -12.5, E, ROCK], ['rope-coils', 180.6, -12.4, W, ROCK],
];
