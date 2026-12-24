// Where things lie in the lantern makers' yards, on the dry ground behind the floating market. City metres. One house stands in the middle, and one walks round it through every colour they dye:
// white paper in the north, then yellow and orange, red, violet, and blue. By the colour over his head he knows where he is.
import { STREET } from '../riverside/where';

export const Y = STREET + .03;
export type P = readonly [x: number, z: number];
export type RGB = readonly [r: number, g: number, b: number];
/** one of the city's houses: its middle, half its width and depth, its turn (rad), and its roof */
export interface House { x: number; z: number; hx: number; hz: number; yaw: number; top: number }
const house = (x: number, z: number, hx: number, hz: number, yaw: number, top: number): House => ({ x, z, hx, hz, yaw, top });
export const HOUSES = {
  north: house(-13, -72, 6.5, 4.8, .07, 80.6), corner: house(6.56, -76.82, 5.21, 3.86, -.1, 79), middle: house(-3.43, -60.68, 4.8, 4.12, .07, 82), west: house(-25.6, -65.88, 4.86, 4.68, 0, 79), south: house(-21.18, -53.75, 4.21, 3.95, .16, 82), east: house(14.76, -59.08, 5.72, 3.89, 0, 85),
} as const;
/** a place at a house: `u` along its own width, `v` along its depth */
export const on = ({ x, z, yaw }: House, u: number, v: number): P => [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)];
/** is that place in it, or closer to it than `r`? */
export const hits = ({ x, z, hx, hz, yaw }: House, px: number, pz: number, r = 0): boolean => { const dx = px - x, dz = pz - z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < hx + r && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) < hz + r; };
const OUT = .04;
/** a side of it, from its left to its right end as one sees it from outside */
export function side(h: House, of: 'n' | 'e' | 's' | 'w'): { left: P; right: P } {
  const X = h.hx + OUT, Z = h.hz + OUT; return of === 's' ? { left: on(h, -h.hx, Z), right: on(h, h.hx, Z) } : of === 'n' ? { left: on(h, h.hx, -Z), right: on(h, -h.hx, -Z) } : of === 'e' ? { left: on(h, X, h.hz), right: on(h, X, -h.hz) } : { left: on(h, -X, -h.hz), right: on(h, -X, h.hz) };
}
/** the great round tower's foot closes the yards in the south: its z at an x */
export const tower = (x: number): number => 3.9 - Math.sqrt(50.9 ** 2 - (x - 2) ** 2);

export const DYES = { white: [1, .7, .38], yellow: [1, .56, .06], orange: [1, .27, .03], red: [1, .06, .03], violet: [.62, .12, .85], blue: [.06, .4, 1], green: [.08, .85, .55] } as const satisfies Record<string, RGB>;
export type Dye = keyof typeof DYES;
/** cords from wall to wall with lanterns drying on them: from, to, how high over the paving, and what they were dyed with */
export const CORDS: readonly (readonly [ax: number, az: number, bx: number, bz: number, up: number, dye: Dye])[] = [
  // the broad way in from the market: paper that is still white
  [-6.7, -75.6, 1.1, -74.6, 5.3, 'white'], [-6.5, -73, 1, -73.6, 6, 'white'], [-6.3, -70.4, 1, -73.6, 5.2, 'white'], [-6.2, -68, 1, -65.2, 5.8, 'white'],
  // between the house in the north and the one in the south-west
  [-8.4, -67.4, -8.5, -64.5, 4.8, 'yellow'], [-11, -67.2, -8.4, -62.6, 5.6, 'yellow'], [-14, -67, -8.3, -60.6, 6.2, 'yellow'], [-17, -66.8, -17.6, -58.4, 5.4, 'orange'], [-20.6, -65, -8.4, -61.6, 7, 'yellow'], [-20.6, -62.6, -8.2, -59, 6, 'orange'],
  // round the great lantern
  [-17.5, -57.4, -8, -57, 6.4, 'red'], [-17, -54.2, -7.9, -56.3, 5.8, 'red'], [-16.5, -50.8, -7.9, -56.3, 6.6, 'orange'], [-16.4, -50.6, -10.4, -45.5, 5.4, 'red'],
  // under the tower
  [-6.8, -56.3, -5.6, -46.6, 5.4, 'violet'], [-3.4, -56.5, -1.8, -46.9, 6.2, 'violet'], [.2, -56.8, 2, -47, 5.4, 'violet'], [1.7, -56.9, 6.4, -46.8, 6, 'violet'], [1.7, -56.9, 9, -55.3, 5.4, 'violet'],
  // and up the eastern side, where they dye
  [1.5, -59.2, 9, -57, 5.8, 'blue'], [1.3, -61.6, 9, -61.4, 5.4, 'blue'], [1.1, -65, 9, -62.8, 6, 'blue'], [1.1, -65.1, 6, -72.9, 5.4, 'green'], [1, -73.5, 9, -62.9, 6.4, 'green'], [8.4, -72.7, 9, -62.9, 5.2, 'green'],
];
/** The great lantern lies on its side on two trestles, and one walks through it: its middle, how long it is (along z), its radius, and how high its middle hangs. The paper is on up to that hoop */
export const GREAT = { x: -12.5, z: -53.2, long: 7.4, r: 2.35, up: 1.72, hoops: 13, spokes: 20, paper: 8 } as const;
/** tubs of dye: where, how wide (radius), and what is in them */
export const TUBS: readonly (readonly [x: number, z: number, r: number, dye: Dye])[] = [[3.3, -69.6, .85, 'green'], [5.6, -70.9, .7, 'blue'], [7.7, -68.6, .95, 'blue'], [7.9, -65.9, .7, 'violet'], [3, -67.2, .6, 'red']];
/** shelves of cane where what is finished stands: the middle of the back, the way they look (degrees), how long, and the colour */
export const SHELVES: readonly (readonly [x: number, z: number, turn: number, long: number, dye: Dye])[] = [[-20.55, -63.6, 90, 3.6, 'orange'], [-14.6, -66.75, 4, 3.4, 'yellow'], [-17.05, -54.6, 99, 2.6, 'red'], [8.85, -59.4, -90, 2.8, 'blue']];
/** dyed sheets on lines along the tower's foot: from, to, and the colours */
export const SHEETS: readonly (readonly [ax: number, az: number, bx: number, bz: number, dyes: readonly Dye[]])[] = [[-6.6, -48, -1.4, -48.4, ['violet', 'red', 'violet', 'blue']], [.6, -48.5, 5.8, -48.2, ['blue', 'violet', 'violet', 'red']]];
/** tables where the hoops are bent and the paper is pasted on: where, and the turn (degrees; whoever works there stands at its -z) */
export const TABLES: readonly (readonly [x: number, z: number, turn: number, paper: Dye | null])[] = [[-12, -64.2, 10, 'yellow'], [-15.6, -62.2, -14, null], [-9.6, -61.4, 86, 'orange'], [4.6, -52.8, 20, 'violet']];
/** the fences: across the ways out that lead nowhere yet */
export const FENCES: readonly (readonly [P, P])[] = [[[-30.4, -61.1], [-25.9, -56.9]], [[-16.3, -50.4], [-16.3, -43.7]], [[9, -55.1], [9, -53]], [[9, -49], [9, -46.6]], [[11.2, -72.4], [10.6, -69.7]], [[9.8, -66.1], [9.1, -63]]];
