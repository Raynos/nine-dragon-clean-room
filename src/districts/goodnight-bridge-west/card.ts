// D22, Goodnight Bridge: its western third, where rope is made, and the stair from its end down to the ledge under the Hanging Village. (The card of the whole is in ../goodnight-bridge.)
//
//   Shape      a street as straight as rope needs it, one gap in its side, and a stair of steel that turns once in the air
//   Light      warm bulbs under the ropes; at the end the evening sky and the red house
//   Landmark   nine strands over the street, all of them turned by one great wheel
//   Only here  the bridge is the longest straight floor up here, so all rope is twisted on it: for the show's flying, and for the houses that hang in the cliff
//   And        a bridge of its own rope, from the stair's head to the village's second row: the short way to Engine Row
//   Trouble    coil thieves at the deck's end. What they take goes down the stair by night
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { DECK, EAST, MID, SQUARE, WARD, WEST, spot } from '../goodnight-bridge/where';
import { BENCH, FROM, LEDGE, ROW, SPAN, STAIR, TERRACE, TO, YARD } from './where';

const RAD = Math.PI / 180, mark = (x: number, q: number, turn: number, up = .05): Mark => { const [a, y, z] = spot(x, q, up); return { at: { x: a, y, z }, facing: turn * RAD }; }, foot = { x: STAIR.head + .5, y: LEDGE, z: (STAIR.lower[0] + STAIR.lower[1]) / 2 };
export const card: Card = {
  id: 'goodnight-bridge-west', partOf: 'goodnight-bridge', number: 22, name: 'Goodnight Bridge',
  box: { min: { x: STAIR.end - .3, y: LEDGE + 1.6, z: TERRACE.z0 }, max: { x: TO - .4, y: 362, z: MID + 11 } },
  // (its box begins over the ledge, for that is the cliff stair's)
  floor: [[TO - .4, -72], [TO - .4, -50], [FROM, -50], [FROM, STAIR.lower[1]], [STAIR.end - .3, STAIR.lower[1]], [STAIR.end - .3, -72], [TERRACE.x0, -72], [TERRACE.x0, TERRACE.z0], [TERRACE.x1, TERRACE.z0], [TERRACE.x1, -72]],
  walk: [{ min: { x: FROM, y: DECK - 1, z: MID - 10.2 }, max: { x: TO - .4, y: 360, z: MID + 10.2 } }, { min: { x: STAIR.end, y: LEDGE - .3, z: MID - 10.2 }, max: { x: FROM + .4, y: DECK + 6, z: STAIR.lower[1] + .6 } }, { min: { x: TERRACE.x0, y: DECK - 1, z: TERRACE.z0 }, max: { x: TERRACE.x1, y: ROW + 5, z: MID - 10 } }],
  ways: [{ ...mark(TO + .1, 0, EAST), wide: 6.7, high: 6.4, to: 'goodnight-bridge' }],
  joins: [{ at: foot, to: 'cliff-stair' }, /* (from the second row nobody comes down to the first on foot, but by the ledge) */ { at: { x: SPAN.a[0] + .9, y: ROW, z: TERRACE.z0 }, to: 'hanging-village', round: 150 }],
  covers: [{ min: { x: -169.4, y: DECK - .1, z: -71.9 }, max: { x: TO - .4, y: 358, z: -50 } }],
  // the house whose place is the ropemakers' yard
  gone: [{ min: { x: YARD.x0 - .3, y: DECK - .1, z: MID + 2.8 }, max: { x: YARD.x1 + .3, y: 349, z: MID + 10.6 } },
    // where the hanging bridge begins: the plain rails at the end of the village's second row, and a beam across at the height of his head
    { min: { x: -179.6, y: 340.4, z: -88.4 }, max: { x: -178.4, y: 341, z: -85 } }, { min: { x: -178.2, y: 340.4, z: -90.6 }, max: { x: -177, y: 341, z: -87.4 } }, { min: { x: -182.4, y: 341, z: -86.4 }, max: { x: -175, y: 342.4, z: -84.2 } }],
  // the bare city's stalls, beams and signs would stand among ours
  unpainted: [{ min: { x: FROM, y: DECK - .3, z: -72.4 }, max: { x: TO - .4, y: 358, z: -49.6 } }, { min: { x: TERRACE.x0, y: ROW - .1, z: TERRACE.z0 }, max: { x: TERRACE.x1 + .4, y: 343, z: MID - 10 } }],
  spots: { rise: mark(-118, 0, WEST), yard: mark(-144.6, 7.4, SQUARE), end: mark(-167, 0, WEST), head: mark(-178.1, -7.7, WEST), smith: mark(BENCH.x, BENCH.q - 1.15, SQUARE), 'smith-keeper': mark(BENCH.x, BENCH.q + .8, WARD) },
  open: true, stops: {},
};
