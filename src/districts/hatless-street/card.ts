// The ground of a side story (What a Hat Is For): one stair street behind the temple, on the empty deck over Temple Street. One comes to it from the public stair's street at 180 (../coffin-stair).
// Its lamps are out on the city's last day, from the end of mission 18 to the end of mission 19.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import states from './states.json';
import { BACK, DECK, DOWNWARD, END, FIRST, GATE, GORGE, HALF, LANE, OUTLINE, RIDGE, ROCK, TENTH, UPWARD, levelOf, roofAt, spot } from './where';

const mark = (s: number, t: number, up: number, facing: number): Mark => { const [x, y, z] = spot(s, t, up + .05); return { at: { x, y, z }, facing }; };
export const card: Card = {
  id: 'hatless-street', number: 0, story: true, open: true, name: 'Hatless Street',
  box: { min: { x: -161, y: DECK - 1, z: -34 }, max: { x: -118, y: DECK + 14, z: 48 } }, floor: OUTLINE,
  walk: [{ min: { x: -145, y: DECK - 1, z: -33 }, max: { x: -128, y: DECK + 6, z: -2 } }, { min: { x: -160, y: DECK - 1, z: -8 }, max: { x: -119, y: DECK + 13.5, z: 47 } }],
  ways: [{ at: { x: GATE.x, y: DECK, z: GATE.z }, facing: GATE.facing, wide: GATE.wide, high: 3, over: 3, to: 'coffin-stair' }],
  after: { mission: states.out, card: {}, then: [{ mission: states.back, card: {} }] }, stops: {},
  spots: {
    rise: mark(3, 1.6, 0, UPWARD), foot: mark(3.4, 0, 0, UPWARD), middle: mark(FIRST + 20.5, 0, levelOf(2), UPWARD), tenth: mark(TENTH.s, -HALF + 1.7, levelOf(4), GORGE), head: mark(END - 4, .6, levelOf(4), DOWNWARD),
    lane: { at: { x: LANE[1]![0], y: DECK + .05, z: LANE[1]![1] }, facing: 0 }, roof: mark(FIRST + 34, BACK - 2.4, roofAt(FIRST + 34), DOWNWARD), ridge: mark(RIDGE.s - 1.9, RIDGE.t + .6, roofAt(RIDGE.s), UPWARD), rock: mark(FIRST + 12, 0, levelOf(1), ROCK),
  },
};
