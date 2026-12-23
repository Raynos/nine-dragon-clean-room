// D11, The Foundry, its second piece: the rolling street. The iron that is poured at the furnace comes here red once more, and is rolled out into bars.
// (The card of the district, its ten lines, is in ../foundry.)
//
//   Shape      the street goes on, but stacks of bed frames, up to one's chest, make a crooked lane of it.
//   Moving     round the stacks, or over the table on which the bar runs, while it is at the other end.
//   Light      one red bar, 5 m long, that goes back and forth through the rolls: its light runs along the houses with it.
//   Landmark   the wheel that drives the rolls.
//   Runs it    nobody whom one could ask; so bars are carried off here at night, and the gate's guards come by.
import type { Card } from '../../zone/city/district';
import { DECK, mark, spot } from '../foundry/where';
import { PIECE } from './where';

/** its floor seen from above, down the west side and up the east: the first piece's box lies over its beginning, since the street runs aslant */
const EDGE = Array.from({ length: 9 }, (_, i) => PIECE.from + .5 + (PIECE.to - PIECE.from) * i / 8), side = (s: number, q: number): readonly [number, number] => { const [x, , z] = spot(s, q); return [x, z]; };

export const card: Card = {
  open: true, id: 'foundry-rolls', partOf: 'foundry', number: 11, name: 'The Foundry', /* (no stop of its own; tools/walk.mjs opens it by this word) */ stops: {},
  box: { min: { x: -124, y: DECK - 2, z: 157 }, max: { x: -66, y: DECK + 20, z: 222 } }, floor: [...EDGE.map((s) => side(s, -9)), ...[...EDGE].reverse().map((s) => side(s, 9))],
  walk: [{ min: { x: -101, y: DECK - .5, z: 157 }, max: { x: -66, y: DECK + 9, z: 186 } }, { min: { x: -113, y: DECK - .5, z: 178 }, max: { x: -76, y: DECK + 9, z: 205 } }, { min: { x: -118, y: DECK - .5, z: 192 }, max: { x: -86, y: DECK + 9, z: 217 } }],
  ways: [{ ...mark(88.6, 0, 180), wide: 17, high: 5, over: 4, to: 'foundry' }, /* the open half of the yard's gate */ { ...mark(143.4, -4.2), wide: 8.2, high: 5, over: 4, to: 'yard-stair' }],
  // the plain workshops of both rows, which stay solid; not the floor
  covers: [{ min: { x: -121, y: DECK - .1, z: 157 }, max: { x: -85.4, y: DECK + 9, z: 212 } }, { min: { x: -101, y: DECK - .1, z: 168.6 }, max: { x: -66, y: DECK + 9, z: 221 } }],
  unpainted: [{ min: { x: -122, y: DECK - .1, z: 162.6 }, max: { x: -66, y: DECK + 14, z: 218 } }],
  spots: { /** where he gets up after he was beaten */ rise: mark(92, .6), lane: mark(101, -4.4), rolls: mark(110, -1.6, 90), table: mark(116.4, 3.3), yard: mark(124.6, -3.6), end: mark(141.6, .4, 180), 'find 1': mark(95.8, -6.6, -90), 'find 2': mark(114.6, 6.6, 90) },
};
