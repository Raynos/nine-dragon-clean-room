// Where everything in Tsui's loft stands (./loft.ts draws it): the storey over the street in the plain gate house, and the stair up to it. In the city's
// metres, without a picture, so that the card can have its marks.
import type { Mark } from '../../../pages/one/types';
import type { Hand } from './hands';
import { DECK, MID, WEST_GATE as G } from './where';

export type Six = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];
/** its boards; the walls' inner faces; its ceiling. South of `door` lies the landing over the stair */
export const LOFT = { floor: 345.1, x0: G.x - 4.3, x1: G.x + 4.3, z0: MID - 8.6, z1: MID + 8.6, high: 5.4, /** the wall between: its two faces */ door: MID + 3, back: MID + 3.2, /** half the way in */ half: .7, tall: 2.45 } as const;
/** the two flights: each `n` steps along x, `at` and half its width across. The first goes west, the second east again, over the landing between them */
const RISE = LOFT.floor - DECK - .03, N = 20, STEP = { high: RISE / (2 * N), deep: .27 } as const, WEST = G.x - 2.5, EAST = WEST + N * STEP.deep, LOW = { z: MID + 8.25, half: .78 }, UP = { z: MID + 6.4, half: .78 }, MIDWAY = DECK + .03 + N * STEP.high;
/** the hole in the ceiling over the second flight */
export const HOLE = { x0: WEST - .1, x1: EAST, z0: UP.z - UP.half - .04, z1: UP.z + UP.half + .04 } as const;
export const FOOT = { z: MID + (G.from + G.to) / 2, wide: 2 * G.half, deep: G.to - G.from } as const;
const T = .2, { floor: Y, x0, x1, z0, z1, high } = LOFT, TOP = Y + high, MIDX = G.x;
/** the wide windows over the racks, painted over from inside as the show's people do: along the wall from z to z, from y to y */
export const PANES = { from: Y + 3, to: Y + 4.5, z: [[z0 + .6, z0 + 5.4], [z0 + 6, LOFT.door - .5]] } as const;
/** walls, floor and ceiling of the storey over the street */
export const SHELL: readonly Six[] = [
  [x0 - T, x0, G.over - .1, G.roof, z0 - T, z1 + T], [x1, x1 + T, G.over - .1, G.roof, z0 - T, z1 + T], [x0, x1, G.over - .1, G.roof, z0 - T, z0], [x0, x1, G.over - .1, G.roof, z1, z1 + T],
  // the wall with the way in
  [x0, MIDX - LOFT.half, Y - .05, TOP, LOFT.door, LOFT.back], [MIDX + LOFT.half, x1, Y - .05, TOP, LOFT.door, LOFT.back], [MIDX - LOFT.half, MIDX + LOFT.half, Y + LOFT.tall, TOP, LOFT.door, LOFT.back],
];
/** a plate with the stair's hole in it */
const holed = (a: number, b: number, y0: number, y1: number, c: number, d: number): Six[] => [[a, b, y0, y1, c, HOLE.z0], [a, b, y0, y1, HOLE.z1, d], [a, HOLE.x0, y0, y1, HOLE.z0, HOLE.z1], [HOLE.x1, b, y0, y1, HOLE.z0, HOLE.z1]];
/** the beam floor over the street, as the city had it, and the boards on it */
export const SLAB: readonly Six[] = holed(G.x - G.half - .35, G.x + G.half + .35, G.ceiling, G.over, MID - 9.5, MID + 9.5);
export const BOARDS = holed(x0, x1, G.over, Y, z0, z1), LID: Six = [x0 - T, x1 + T, TOP, G.roof, z0 - T, z1 + T];
/** the flights' handrails: along x from foot to head, before the solid pieces that `railsOf` has for them */
export const SLOPES: readonly (readonly [from: readonly [number, number], to: readonly [number, number], z: number])[] = [[[EAST, DECK + .03], [WEST, MIDWAY], LOW.z - LOW.half - .04], ...[UP.z - UP.half - .02, UP.z + UP.half + .02].map((z) => [[WEST, MIDWAY], [EAST, LOFT.floor], z] as const)];
const flight = (low: number, west: boolean, { z, half }: { z: number; half: number }): Six[] => Array.from({ length: N }, (_, i) => { const a = west ? EAST - (i + 1) * STEP.deep : WEST + i * STEP.deep, y = low + (i + 1) * STEP.high; return [a, a + STEP.deep, y - .3, y, z - half, z + half]; });
export const STEPS: readonly Six[] = [...flight(DECK + .03, true, LOW), ...flight(MIDWAY, false, UP), [G.x - G.half + .16, WEST, MIDWAY - .2, MIDWAY, UP.z - UP.half, MID + G.to - .16]];
/** what one holds on to: `slopes` beside the flights, the rest before the landing halfway and round the hole upstairs */
export const railsOf = (slopes = true): Six[] => {
  const out: Six[] = [], beside = (low: number, west: boolean, z: number): void => { for (let i = 0; i < N; i += 2) { const a = west ? EAST - (i + 2) * STEP.deep : WEST + i * STEP.deep, y = low + (i + 1) * STEP.high; out.push([a, a + 2 * STEP.deep, y - .25, y + 1.05, z - .03, z + .03]); } };
  if (slopes) { beside(DECK + .03, true, LOW.z - LOW.half - .04); beside(MIDWAY, false, UP.z - UP.half - .02); beside(MIDWAY, false, UP.z + UP.half + .02); }
  out.push([G.x - G.half + .16, WEST, MIDWAY - .2, MIDWAY + 1.05, UP.z - UP.half - .06, UP.z - UP.half]);
  for (const z of [HOLE.z0 - .03, HOLE.z1 + .03]) out.push([HOLE.x0, HOLE.x1, Y, Y + 1.05, z - .03, z + .03]); out.push([HOLE.x0 - .06, HOLE.x0, Y, Y + 1.05, HOLE.z0 - .06, HOLE.z1 + .06]); return out;
};
/** the four racks: their middles along the walls, half their length, how deep and how high. Three shelves; what stands on them is in LOFT_HANDS */
export const RACK = { half: 1.12, deep: .6, high: 2.35, shelves: [.12, 1.24] } as const;
export const RACKS: readonly (readonly [x: number, z: number, turn: 90 | -90])[] = [[x0 + RACK.deep / 2, MID - 5.4, 90], [x0 + RACK.deep / 2, MID - .8, 90], [x1 - RACK.deep / 2, MID - 5.4, -90], [x1 - RACK.deep / 2, MID - .8, -90]];
const RAD = Math.PI / 180, mark = (x: number, z: number, turn: number, y: number = Y): Mark => ({ at: { x, y: y + .05, z }, facing: turn * RAD });
/** where she stands and he comes in, where she takes a chair from each rack, and the door on the street */
export const loftSpots: Readonly<Record<string, Mark>> = {
  tsui: mark(MIDX, z0 + 2, 0), 'tsui-in': mark(MIDX, LOFT.door - 2, 180), 'loft-door': mark(MIDX + 3.35, MID + 2.4, 0, DECK), landing: mark(MIDX, LOFT.back + .9, 180),
  ...Object.fromEntries(RACKS.map(([x, z, turn], i) => [`tsui-rack-${i + 1}`, mark(x + (turn > 0 ? .74 : -.74), z, -turn)])),
};
/** `gone`: the house's south foot, its floor over the street and the storey on that. Three boxes, so that the north foot keeps its own */
export const LOFT_GONE = [
  { min: { x: G.x - 5, y: DECK - .1, z: MID + 3.2 }, max: { x: G.x + 5, y: G.ceiling + .1, z: MID + 9.7 } }, { min: { x: G.x - 5.3, y: G.ceiling - .1, z: MID - 9.8 }, max: { x: G.x + 5.3, y: G.over + .1, z: MID + 9.8 } },
  { min: { x: G.x - 4.7, y: G.over - .1, z: MID - 9 }, max: { x: G.x + 4.7, y: G.roof + .1, z: MID + 9 } },
] as const;

/** `carved`: the ends of the two houses beside it, which reach 1.4 and 1.6 m into the gate house */
export const LOFT_CARVED = [{ min: { x: -100.575, y: DECK, z: MID + 3.25 }, max: { x: G.x + G.half, y: 353.25, z: MID + 9.55 } }, { min: { x: -100.825, y: DECK, z: MID - 9.55 }, max: { x: G.x + G.half, y: 350.25, z: MID - 3.25 } }] as const;

const onRack = (i: number, name: string, along: number, up: number, turn = 0): Hand => { const [x, z, t] = RACKS[i]!; return [name, x, z + along - MID, t + turn, Y - DECK + up]; };
/** chairs, all painted alike, crates, and what else a rehearsal needs. Nobody can tell balsa from oak here */
export const LOFT_HANDS: readonly Hand[] = [
  ...[0, 1, 2, 3].flatMap((i): Hand[] => [onRack(i, 'lacquer-chair', -.76, .13), onRack(i, 'lacquer-chair', -.16, .13, i % 2 ? 6 : -5), ...(i % 2 ? [onRack(i, 'lacquer-chair', .52, .13)] : []), onRack(i, 'lacquer-chair', i % 2 ? .1 : .7, 1.25)]),
  ['stage-weights', x1 - .45, MID + 2.3 - MID, -90, Y - DECK], ['rope-coils', x0 + .45, 2.2, 90, Y - DECK], ['paint-pots', x0 + .5, 8, 90, Y - DECK], ['costume-chest', x1 - 1.4, 8.15, 180, Y - DECK], ['joiner-trestles', G.x - 3.2, 4.3, 0, .03],
];
