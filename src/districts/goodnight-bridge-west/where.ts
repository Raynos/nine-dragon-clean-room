// Where everything stands on the western third of Goodnight Bridge: the ropemakers' street, its open side where one house is missing, the square of steel at the deck's end, and the
// stair from there down to the ledge under the Hanging Village. The deck and the houses are the city's own pieces (878defec). x and `q` as in ../goodnight-bridge/where.ts.
import type { Home, Rail } from '../goodnight-bridge/where';
import { DECK, DRAWN, MID } from '../goodnight-bridge/where';

type V3 = [number, number, number];
/** from the deck's western end to where the first part begins */ export const FROM = -177.02, TO = DRAWN;
/** the ledge under it, the city's (../cliff-stair) */ export const LEDGE = 325.03;
const home = (id: string, x0: number, x1: number, side: 1 | -1, top: number): Home => ({ id, x0, x1, side, from: 3.25, to: 9.55, top });
export const HOMES: readonly Home[] = [
  home('rope s1', -116.17, -110.83, 1, 344.25), home('rope s2', -121.77, -116.43, 1, 350.25), home('rope s3', -129.17, -122.03, 1, 347.25), home('rope s4', -138.8, -130.46, 1, 353.25),
  home('rope s6', -155.87, -148.73, 1, 347.25), home('rope s7', -163.27, -156.13, 1, 353.25), home('rope s8', -168.87, -163.53, 1, 344.25),
  home('rope n1', -120.22, -113.08, -1, 353.25), home('rope n2', -128.82, -120.48, -1, 344.25), home('rope n3', -137.11, -129.97, -1, 347.25), home('rope n4', -145.71, -137.37, -1, 347.25),
  home('rope n5', -155.71, -145.97, -1, 344.25), home('rope n6', -161.31, -155.97, -1, 344.25), home('rope n7', -168.87, -162.73, -1, 347.25),
];
/** between s4 and s6 the city's house is taken out: the ropemakers' yard, open to the edge */ export const YARD = { x0: -148.73, x1: -138.8 } as const;
/** a railing wherever no house reaches the edge */
export const RAILS: readonly Rail[] = ([1, -1] as const).flatMap((side) => { const own = HOMES.filter((h) => h.side === side).sort((a, b) => a.x0 - b.x0), ends = [FROM, ...own.flatMap((h) => [h.x0, h.x1]), TO], out: Rail[] = []; for (let i = 0; i < ends.length; i += 2) if (ends[i + 1]! - ends[i]! > .05) out.push({ side, x0: ends[i]!, x1: ends[i + 1]! }); return out; });

/** The stair: from a landing before the deck's end westward to the middle landing, and back under itself to the ledge. `n` treads each, and as many risers and one */
export const STAIR = { n: 35, tread: .28, head: -179.2, turn: -189, end: -191.4, half: 331.39, upper: [-70.4, -67], lower: [-64.6, -61.2] } as const;
/** the landing at its head: z from the deck's northern corner on */ export const HEAD = { x0: STAIR.head, x1: FROM, z0: MID - 10, z1: -60.6 } as const;
/** the height of tread i (0 is the first below its landing) of the upper or the lower flight, and its x from, to */
export const step = (low: boolean, i: number): { y: number; x0: number; x1: number } => { const { n, tread, head, turn, half } = STAIR, top = low ? half : DECK, foot = low ? LEDGE : half, x = low ? turn + i * tread : head - (i + 1) * tread; return { y: top - (top - foot) * (i + 1) / (n + 1), x0: x, x1: x + tread }; };
/** The hanging bridge to the village's second row: a level floor of boards round that row's last house (x, z of its corners), and from there the span to the landing at the stair's head,
 *  its middle line from `a` to `b`, half its width, and how far it hangs through */
export const ROW = 339.69, TERRACE = { x0: -180.6, x1: -177.15, z0: -88.62, z1: -85.4 } as const;
export const SPAN = { a: [-179.1, ROW, TERRACE.z1], b: [-178.1, DECK, MID - 10], half: .95, sag: .25 } as const;
/** a point of it: t from 0 at the village to 1 at the deck, `side` metres to the east, `up` over its boards */
export const onSpan = (t: number, side = 0, up = 0): V3 => { const { a, b, sag } = SPAN; return [a[0] + (b[0] - a[0]) * t + side, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag + up, a[2] + (b[2] - a[2]) * t]; };
/** the railings of the deck's end and of the stair's landings, level: from, to (x, z), their height, and which way is out (degrees) */
export interface Level { from: readonly [number, number]; to: readonly [number, number]; y: number; out: number }
export const LEVELS: readonly Level[] = [
  { from: [FROM + .1, HEAD.z1], to: [FROM + .1, MID + 10], y: DECK, out: -90 },
  // (the landing's north side is open where the span comes in, and so is the terrace's south side)
  { from: [HEAD.x1 - .05, HEAD.z0 + .12], to: [HEAD.x1, HEAD.z0 + .12], y: DECK, out: 180 },
  { from: [TERRACE.x1 - .1, TERRACE.z0], to: [TERRACE.x1 - .1, TERRACE.z1], y: ROW, out: 90 }, { from: [SPAN.a[0] + SPAN.half, TERRACE.z1 - .1], to: [TERRACE.x1, TERRACE.z1 - .1], y: ROW, out: 0 }, { from: [TERRACE.x0, TERRACE.z1 - .1], to: [SPAN.a[0] - SPAN.half, TERRACE.z1 - .1], y: ROW, out: 0 }, { from: [TERRACE.x0 + .1, TERRACE.z0], to: [TERRACE.x0 + .1, TERRACE.z1], y: ROW, out: -90 },
  { from: [HEAD.x0, HEAD.z1 - .12], to: [HEAD.x1 + .1, HEAD.z1 - .12], y: DECK, out: 0 }, { from: [HEAD.x0 + .1, STAIR.upper[1]], to: [HEAD.x0 + .1, HEAD.z1 - .1], y: DECK, out: -90 },
  { from: [STAIR.end + .1, STAIR.upper[0]], to: [STAIR.end + .1, STAIR.lower[1]], y: STAIR.half, out: -90 }, { from: [STAIR.end, STAIR.upper[0] + .1], to: [STAIR.turn, STAIR.upper[0] + .1], y: STAIR.half, out: 180 },
  { from: [STAIR.end, STAIR.lower[1] - .1], to: [STAIR.turn, STAIR.lower[1] - .1], y: STAIR.half, out: 0 }, { from: [STAIR.turn - .1, STAIR.upper[1]], to: [STAIR.turn - .1, STAIR.lower[0]], y: STAIR.half, out: 90 },
];
/** the bars from house to house that the ropes run over, and those where dyed hanks hang to dry: x, and m over the deck */
export const RUN = { xs: [-112.6, -119.6, -126.6, -133.6, -140.6], high: 3.62, qs: [-1.6, -1.2, -.8, -.4, 0, .4, .8, 1.2, 1.6] } as const;
export const DRY = { xs: [-151, -154.4, -157.8, -161.2, -164.6], high: 4.15 } as const;
/** the great wheel in the yard, that twists all strands at once, and its size */ export const WHEEL = { x: -145.9, q: 4.75, r: 1.18, axle: 1.42 } as const;
/** drums as high as a man's hip: x, q, half their size, how far they are full, and the turn of those that stand on their rim (left out: they lie on a disc). Close to the railing and to
 *  one another: in the slot behind them somebody who had hopped over was shut in */
export const DRUMS: readonly (readonly [x: number, q: number, r: number, half: number, dye: number, turn?: number])[] = [[-139.46, 9.2, .74, .46, 0], [-140.63, 9.32, .6, .4, 2], [-148.03, 9.23, .66, .44, 1, 20], [-169.66, -9.07, .9, .55, 1], [-171.2, -9.13, .7, .45, 3, -35], [-169.6, 9.13, .82, .5, 2], [-111.2, -4.6, .7, .45, 0, 90]];
/** the bench in the yard where hooks and harness are sold and mended */ export const BENCH = { x: -141.5, q: 4.6 } as const;
/** the derrick at the deck's end: its foot, and where its line goes down */ export const DERRICK = { x: -175.9, q: 6.4, high: 4.6, out: -179.6 } as const;
export const deck = (x: number, q: number, up = 0): V3 => [x, DECK + up, MID + q];
