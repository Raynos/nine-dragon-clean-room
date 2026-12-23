// Where everything stands at the eastern end of Goodnight Bridge: the deck's last 72 m with its homes, the square of lanterns, the iron stair down, and on the rock at 330
// the ball court with the pipe across it. Measured on the city's own pieces (878defec). x and `q` as in ../goodnight-bridge/where.ts.
import type { Home, Rail } from '../goodnight-bridge/where';
import { DECK, MID } from '../goodnight-bridge/where';

type V3 = [number, number, number]; export type Flat = readonly [x: number, z: number];
export const FROM = 104, TO = 176;
/** the last house over the street */
export const OVER = { x: 112, half: 4.8, from: 3.35, to: 9.45, ceiling: 344.25, over: 345.05, roof: 351.05 } as const;
const home = (id: string, x0: number, x1: number, side: 1 | -1, top: number): Home => ({ id, x0, x1, side, from: 3.25, to: 9.55, top });
export const HOMES: readonly Home[] = [
  home('end s1', 116.85, 123.55, 1, 347.25), home('end s2', 124.98, 134.72, 1, 347.25), home('end s3', 136.35, 143.5, 1, 347.25),
  home('end n1', 120.85, 126.2, -1, 347.25), home('end n2', 126.45, 131.8, -1, 350.25), home('end n3', 132.05, 141.8, -1, 344.25), home('end n4', 143.48, 148.83, -1, 344.25),
];
/** a railing wherever no house reaches the edge */
export const RAILS: readonly Rail[] = [
  { side: 1, x0: FROM, x1: 107.2 }, { side: 1, x0: 123.55, x1: 124.98 }, { side: 1, x0: 134.72, x1: 136.35 }, { side: 1, x0: 143.5, x1: TO - .1 },
  { side: -1, x0: FROM, x1: 107.2 }, { side: -1, x0: 116.8, x1: 120.85 }, { side: -1, x0: 126.2, x1: 126.45 }, { side: -1, x0: 131.8, x1: 132.05 }, { side: -1, x0: 141.8, x1: 143.48 }, { side: -1, x0: 148.83, x1: 170 },
];
/** the deck's small annex beside the stair's head, and the railings round it and across the deck's end: from, to (x, z), and which way is out (degrees) */
export const ANNEX = { x0: 170, x1: TO, z0: -76, z1: -71 } as const;
export const ENDS: readonly { from: Flat; to: Flat; out: number }[] = [
  { from: [170.18, -76], to: [170.18, -71], out: -90 }, { from: [170, -75.82], to: [TO, -75.82], out: 180 }, { from: [TO - .18, -71.6], to: [TO - .18, -51], out: 90 },
  // (from there over to the stair's own rail)
  { from: [TO - .18, -71.75], to: [177.3, -72.05], out: 0 },
];
/** the square without a house, where the lanterns hang: poles at these places (x, q), and how high the cords are tied */
export const LANTERNS = { xs: [151.5, 158, 164.5, 171], qs: [-5.6, 5.6], high: 5.1 } as const;
/** The iron stair, the city's own: where its middle line begins and ends, and half its width */
export const STAIR = { from: [176.6, 337.7, -73.52], to: [188.94, 330.05, -78.5], half: 1.5 } as const;
/** the rock it ends on */ export const LOW = 330.05;
/** The court: its floor, its corners from the north round by the east, and the metre along each side where one gets in. In the east the city has left a gap; in the west ours */
export const COURT = { y: 330.5, nw: [158.35, -78.22], ne: [169.95, -71.52], se: [181.65, -91.78], sw: [170.05, -98.48], long: 23.4 } as const;
/** along its long sides, from the north: x, z */
export const west = (s: number): Flat => [COURT.nw[0] + (COURT.sw[0] - COURT.nw[0]) * s / COURT.long, COURT.nw[1] + (COURT.sw[1] - COURT.nw[1]) * s / COURT.long];
export const east = (s: number): Flat => [COURT.ne[0] + (COURT.se[0] - COURT.ne[0]) * s / COURT.long, COURT.ne[1] + (COURT.se[1] - COURT.ne[1]) * s / COURT.long];
export const GAPS = { east: [10.75, 12.7], west: [15.9, 18.3] } as const;
/** The pipe over it, the city's: a point of its middle line, its direction from above, how much it climbs in a metre, how thick it is */
export const PIPE = { at: [168.95, 331.5, -88.05], along: [.9397, -.342], up: .085, r: .8 } as const;
/** The stile over the pipe. `turn`: its own z looks across the pipe to the north */
export const STILE = { x: 168.95, z: -88.05, turn: 20, half: .95, top: 332.46, flat: .95, steps: 6, tread: .3 } as const;
/** a place on the stile: a across, b along (+ to the north) */
export const onStile = (a: number, b: number): Flat => { const t = STILE.turn * Math.PI / 180; return [STILE.x + Math.cos(t) * a + Math.sin(t) * b, STILE.z - Math.sin(t) * a + Math.cos(t) * b]; };
/** a place on the deck, and one on the rock */
export const deck = (x: number, q: number, up = 0): V3 => [x, DECK + up, MID + q];
export const rock = (x: number, z: number, up = 0): V3 => [x, LOW + up, z];
