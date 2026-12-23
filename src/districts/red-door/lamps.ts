// Red Door's round without a fight: the lamps along the terrace are out, and he lights them against the clock in any order he likes. While the theatre
// stands they are for the show; once it lies there they are for those who search the heap. Two rounds, each with a best time of its own.
import { ALONG, spot } from '../../look/street/where';
import type { LampAt, LampsAt } from '../../life/lamps';
import { CANOPY, IN, NORTH, OUT, SOUTH } from './frame';

const place = (s: number, q: number, up = 0) => { const [x, y, z] = spot(s, q, up); return { x, y, z }; }, lamp = (id: string, s: number, q: number, arm: number, up = 0): LampAt => ({ id, at: place(s, q, up), arm });
/** before the theatre falls: both ends, the passage beside the house, the rail, and one up on the canopy over its door */
const SHOW: LampsAt = {
  id: 'red-door-show', name: 'Lamps before the show', word: 'Light the lamps', start: place(16.3, 5.6, .05), facing: IN, prize: 'step-boots', medals: { gold: 18.5, silver: 25, bronze: 38 },
  lamps: [lamp('south-steps', 38.6, 8.1, IN), lamp('rail', 30.2, 10.7, IN), lamp('canopy', 18.6, .5, OUT, CANOPY), lamp('middle', .4, 5.9, IN), lamp('north-end', -9.6, 3.7, IN), lamp('passage', -3.6, -12, NORTH)],
};
/** (at the north end, for the button before the theatre is a mission's) after it: up on the heap and on the boards over its slope, on the small house's roof, at the rail and at both ends */
const HEAP: LampsAt = {
  id: 'red-door-heap', name: 'Light for the heap', word: 'Light the lamps', start: place(-6.6, .6, .05), facing: SOUTH, prize: 'step-boots', medals: { gold: 34, silver: 44, bronze: 65 },
  lamps: [lamp('heap-top', 14, -9.5, OUT, 10.05), lamp('boards', 20, 2.8, OUT, 5.35), lamp('rail', 30.2, 10.7, IN), lamp('south-steps', 38.6, 8.1, IN), lamp('north-end', -9.6, 3.7, IN), lamp('small-house', -17, 4, SOUTH, 5.95), lamp('passage', -3.6, -12, NORTH)],
};
export const lamps: readonly LampsAt[] = [SHOW, HEAP];
/** `down`: the theatre lies there */
export const lampsNow = (down: boolean): LampsAt[] => [down ? HEAP : SHOW];
/** (the paving's height, for the test) */ export const FOOT = ALONG.foot;
