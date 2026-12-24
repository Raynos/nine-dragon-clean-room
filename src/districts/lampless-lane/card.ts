// The ground of a side story (Put Out That Light): a lane without a lamp between the riverside and Sparrow Town. The stairwell that leads down to it is Sparrow Town's.
import type { Card } from '../../zone/city/district';
import { NORTH, OUT, ROCK, SOUTH } from '../sparrow-town/where';
import { CEILING, END, FLOOR, GREEN, SCARF, spot } from './where';

const mark = (s: number, q: number, turn: number) => { const [x, y, z] = spot(s, q, .05); return { at: { x, y, z }, facing: turn * Math.PI / 180 }; };
export const card: Card = {
  id: 'lampless-lane', number: 0, story: true, name: 'Lampless Lane',
  box: { min: { x: 187, y: FLOOR - 1, z: 188 }, max: { x: 203, y: FLOOR + CEILING, z: 231 } },
  walk: [{ min: { x: 188, y: FLOOR - 1, z: 188 }, max: { x: 196, y: FLOOR + 9, z: 230 } }],
  // the plain city's fronts, pillars (they reach up to 75.2), slabs (from 62.7) and beams in it, which don't know that it is dark here; they stay solid. And whatever stands painted in the way
  covers: [{ min: { x: 187, y: FLOOR - 1.4, z: 188.05 }, max: { x: 203, y: FLOOR + CEILING + .05, z: 231.2 } }],
  unpainted: [{ min: { x: 187.5, y: FLOOR - .5, z: 184 }, max: { x: 195, y: FLOOR + CEILING - .1, z: 230 } }, /* thin panes of the houses behind the homes' wall, which nobody sees */ ...([[195.18, 206.37], [196.39, 211.71], [196.49, 216.15], [195.76, 230.09]] as const).map(([x, z]) => ({ min: { x: x - .1, y: 65.3, z: z - .1 }, max: { x: x + .1, y: 65.7, z: z + .1 } }))],
  open: true, stops: {},
  spots: { rise: mark(3, 0, SOUTH), foot: mark(-6, 0, SOUTH), scarf: mark(SCARF, .3, SOUTH), door: mark(GREEN, -1.6, ROCK), middle: mark(20, 0, SOUTH), wall: mark(END - 1.6, 0, NORTH), corner: mark(3.4, .6, NORTH), view: mark(4, 1.4, OUT) },
};
