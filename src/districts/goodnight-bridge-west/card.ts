// D22, Goodnight Bridge: its western third, where rope is made, and the stair from its end down to the ledge under the Hanging Village. (The card of the whole is in ../goodnight-bridge.)
//
//   Shape      a street as straight as rope needs it, one gap in its side, and a stair of steel that turns once in the air
//   Light      warm bulbs under the ropes; at the end the evening sky and the red house
//   Landmark   nine strands over the street, all of them turned by one great wheel
//   Only here  the bridge is the longest straight floor up here, so all rope is twisted on it: for the show's flying, and for the houses that hang in the cliff
//   Trouble    coil thieves at the deck's end. What they take goes down the stair by night
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { DECK, EAST, MID, SQUARE, WARD, WEST, spot } from '../goodnight-bridge/where';
import { BENCH, FROM, LEDGE, STAIR, TO, YARD } from './where';

const RAD = Math.PI / 180, mark = (x: number, q: number, turn: number, up = .05): Mark => { const [a, y, z] = spot(x, q, up); return { at: { x: a, y, z }, facing: turn * RAD }; }, foot = { x: STAIR.head + .5, y: LEDGE, z: (STAIR.lower[0] + STAIR.lower[1]) / 2 };
export const card: Card = {
  id: 'goodnight-bridge-west', partOf: 'goodnight-bridge', number: 22, name: 'Goodnight Bridge',
  box: { min: { x: STAIR.end - .3, y: LEDGE + 1.6, z: MID - 11 }, max: { x: TO - .4, y: 362, z: MID + 11 } },
  // (its box begins over the ledge, for that is the cliff stair's)
  floor: [[STAIR.end - .3, -72], [TO - .4, -72], [TO - .4, -50], [FROM, -50], [FROM, STAIR.lower[1]], [STAIR.end - .3, STAIR.lower[1]]],
  walk: [{ min: { x: FROM, y: DECK - 1, z: MID - 10.2 }, max: { x: TO - .4, y: 360, z: MID + 10.2 } }, { min: { x: STAIR.end, y: LEDGE - .3, z: MID - 10.2 }, max: { x: FROM + .4, y: DECK + 6, z: STAIR.lower[1] + .6 } }],
  ways: [{ ...mark(TO + .1, 0, EAST), wide: 6.7, high: 6.4, to: 'goodnight-bridge' }],
  joins: [{ at: foot, to: 'cliff-stair' }],
  covers: [{ min: { x: -169.4, y: DECK - .1, z: -71.9 }, max: { x: TO - .4, y: 358, z: -50 } }],
  // the house whose place is the ropemakers' yard
  gone: [{ min: { x: YARD.x0 - .3, y: DECK - .1, z: MID + 2.8 }, max: { x: YARD.x1 + .3, y: 349, z: MID + 10.6 } }],
  // the bare city's stalls, beams and signs would stand among ours
  unpainted: [{ min: { x: FROM, y: DECK - .3, z: -72.4 }, max: { x: TO - .4, y: 358, z: -49.6 } }],
  spots: { rise: mark(-118, 0, WEST), yard: mark(-144.6, 7.4, SQUARE), end: mark(-167, 0, WEST), head: mark(-178.1, -7.7, WEST), smith: mark(BENCH.x, BENCH.q - 1.15, SQUARE), 'smith-keeper': mark(BENCH.x, BENCH.q + .8, WARD) },
  stops: {},
};
