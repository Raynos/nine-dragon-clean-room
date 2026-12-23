// The ground of a side story (Put Out That Light): a lane without a lamp between the riverside and Sparrow Town, and the city's stairwell that leads down to it.
import type { Card } from '../../zone/city/district';
import { NORTH, OUT, ROCK, SOUTH } from '../sparrow-town/where';
import { CEILING, END, FLOOR, GREEN, SCARF, spot } from './where';

const mark = (s: number, q: number, turn: number) => { const [x, y, z] = spot(s, q, .05); return { at: { x, y, z }, facing: turn * Math.PI / 180 }; };
export const card: Card = {
  id: 'lampless-lane', number: 0, story: true, name: 'Lampless Lane',
  box: { min: { x: 187, y: FLOOR - 1, z: 176 }, max: { x: 203, y: FLOOR + CEILING, z: 231 } },
  // the lane, and the stairwell from its foot to the landing behind Sparrow Town's north gate
  walk: [{ min: { x: 188, y: FLOOR - 1, z: 183 }, max: { x: 196, y: FLOOR + 9, z: 230 } }, { min: { x: 187.4, y: FLOOR - 1, z: 176.6 }, max: { x: 202.6, y: 106, z: 188 } }],
  // the plain city's fronts, floors and beams in it (its walls stay solid), and whatever stands painted in the way
  covers: [{ min: { x: 187, y: FLOOR - .1, z: 189 }, max: { x: 203, y: FLOOR + CEILING - .05, z: 231 } }],
  unpainted: [{ min: { x: 187.5, y: FLOOR - .5, z: 184 }, max: { x: 195, y: FLOOR + CEILING - .1, z: 230 } }],
  stops: {},
  spots: { rise: mark(3, 0, SOUTH), foot: mark(-6, 0, SOUTH), scarf: mark(SCARF, .3, SOUTH), door: mark(GREEN, -1.6, ROCK), middle: mark(20, 0, SOUTH), wall: mark(END - 1.6, 0, NORTH), corner: mark(3.4, .6, NORTH), view: mark(4, 1.4, OUT) },
};
