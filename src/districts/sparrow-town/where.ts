// D17: where the first street of Sparrow Town lies in the city. It runs dead straight along the east wall, 58 m on one level, with the homes at its
// back and the drop before it. Everything here is told as s metres south of its north end and q metres out from its middle: the drop is +q, the cliff -q.
import type { V3 } from '../../look/parts/shape';

const RAD = Math.PI / 180;
/** its floor, the underside of the street above, and how far it leans off due south (degrees) */
export const FLOOR = 103, CEILING = 113.2, LEAN = 1.93;
/** half its width; its length */
export const HALF = 2.5, LONG = 59;
/** the middle of its north end, city metres */
const X = 190.95, Z = 189, C = Math.cos(LEAN * RAD), N = Math.sin(LEAN * RAD);
/** `up`: metres over the floor */
export const spot = (s: number, q: number, up = 0): V3 => [X + N * s - C * q, FLOOR + up, Z + C * s + N * q];
/** turns, degrees: a thing's front, or a man's face, to the drop, to the cliff, up the street and down it */
export const OUT = LEAN - 90, ROCK = LEAN + 90, NORTH = LEAN + 180, SOUTH = LEAN;
/** The city's party walls stand out to the street, one every 4.2 m. Between those of the three middle houses the homes lie 3.5 m back: six bays, open to the street */
export const BAYS = [8.6, 12.8, 17, 21.2, 25.4, 29.6].map((from) => ({ from, to: from + 3.4 }));
/** the homes' fronts: where they stand close to the street, and at the back of the bays */
export const CLOSE = -2.62, BACK = -5.95;
/** the plain pieces of the city that this dresses: floor, homes, walls and the props between them, up to the street above */
export const PLAIN = { min: { x: 186.5, y: 101.9, z: 188 }, max: { x: 206, y: 114.05, z: 249 } } as const;
