// D17, Sparrow Town, its dark stair: one storey under another, and here nobody has hung a lamp up again. A folder of its own, so that a phone holds only the
// storey he is on. (The district's card, its ten lines, is in ../sparrow-town/card.ts.)
import type { Card } from '../../zone/city/district';
import { NORTH, OUT, ROCK, SOUTH } from '../sparrow-town/where';
import { FLOOR, rise, spot } from './where';

const mark = (s: number, q: number, turn: number) => { const [x, y, z] = spot(s, q, rise(s) + .05); return { at: { x, y, z }, facing: turn * Math.PI / 180 }; };
export const card: Card = {
  id: 'sparrow-town-below', partOf: 'sparrow-town', number: 17, name: 'Sparrow Town',
  open: true, stops: {},
  box: { min: { x: 186, y: FLOOR - 2, z: 186 }, max: { x: 196, y: FLOOR + 11, z: 250 } },
  // (the street alone: over the drop beside it hangs the stair to Szeto's gantry)
  floor: [[-2, -6], [62, -6], [62, 2.6], [-2, 2.6]].map(([s, q]) => spot(s!, q!)).map(([x, , z]) => [x, z] as const),
  walk: [{ min: { x: 187.6, y: FLOOR - 1, z: 187.4 }, max: { x: 195, y: FLOOR + 9, z: 249 } }],
  // the plain city's fronts, pillars and beams on this storey, which don't know that it is dark here (they stay solid): the wall is drawn anew in shapes.ts
  covers: [{ min: { x: 186.8, y: FLOOR - .1, z: 188 }, max: { x: 203, y: FLOOR + 14.9, z: 250 } }],
  // the city's own stalls, signs and tubes on this storey: here all of that is out
  unpainted: [{ min: { x: 186.8, y: FLOOR - .1, z: 187.6 }, max: { x: 203, y: FLOOR + 14.8, z: 249.6 } }],
  // by the stairwell, the only way in
  ways: [{ ...mark(.3, 1.6, NORTH), wide: 2.4, high: 3.2, to: 'sparrow-town-steps' }],
  spots: { foot: mark(4, 0, SOUTH), rise: mark(5, 0, SOUTH), cord: mark(8.8, 0, SOUTH), middle: mark(26, 0, SOUTH), top: mark(44, 0, NORTH), door: mark(45, -1.7, ROCK), view: mark(3, 1.4, OUT) },
};
