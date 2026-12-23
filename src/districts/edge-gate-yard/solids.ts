// What is firm in the freight yard, over the city's own deck. The rolling cars are not here (./look.ts): they are only firm while they stand.
import type { Solid } from '../../core/place';
import { guards } from './edge';
import { BOX, DESK, GAP, HOUSE, LEVERS, LIFT, PILES, RIM, SHED, STAIR, STOVE, YARD, ZERO } from './where';

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
/** the steps up to the signal box: how many, how high and how deep each is (box.ts draws them) */
export const STEPS = { n: 22, rise: (BOX.floor - YARD) / 22, run: (STAIR.head - STAIR.foot) / 22 } as const;
/** `way`: the gap in the east fence is open */
export function solids(way = false): Solid[] {
  const y = YARD, { west: w, east: e, north: n, south: o, floor: f, sill, eaves } = BOX, t = .1, fence = 2.4, posts = [w + .15, e - .15].flatMap((x) => [n + .15, o - .15].map((z) => [x, z] as const));
  return [
    // the sheds' fronts, holes and all: whoever went in would only stand before the next wall
    box(SHED.west - .1, SHED.east + .1, y, y + SHED.high + .7, RIM.north - .3, RIM.north), box(SHED.west - .1, SHED.east + .1, y, y + SHED.high + .7, RIM.south, RIM.south + .3),
    box(RIM.west, SHED.west, y, y + fence, RIM.north - .1, RIM.north + .1), box(SHED.east, RIM.east, y, y + fence, RIM.north - .1, RIM.north + .1), box(SHED.east, RIM.east, y, y + fence, RIM.south - .1, RIM.south + .1),
    box(RIM.east - .1, RIM.east + .1, y, y + fence, RIM.north, GAP.z - GAP.half), box(RIM.east - .1, RIM.east + .1, y, y + fence, GAP.z + GAP.half, RIM.south), ...(way ? [] : [box(RIM.east - .06, RIM.east + .06, y, y + fence, GAP.z - GAP.half, GAP.z + GAP.half)]),
    box(RIM.west - .12, RIM.west + .04, y, y + 1.12, RIM.north, STAIR.foot),
    ...PILES.map(([x, z, hx, hz, high]) => box(ZERO.x + x - hx, ZERO.x + x + hx, y, y + high, ZERO.z + z - hz, ZERO.z + z + hz)),
    box(HOUSE.west, HOUSE.east, y, y + HOUSE.high + .14, HOUSE.north, HOUSE.south), box(LIFT.x - LIFT.half - .07, LIFT.x + LIFT.half + .07, y, y + 3.4, LIFT.z - LIFT.half - .07, LIFT.z + LIFT.half + .07),
    // three lamps and the water crane
    ...[[-193.2, 226.1], [-184.4, 245.2], [-177.2, 227.4]].map(([x, z]) => box(x! - .13, x! + .13, y, y + 5.4, z! - .13, z! + .13)), box(-184.45, -183.95, y, y + 3.4, 229.75, 230.25),
    // the signal box: legs, floor, walls to the sill with the stair's mouth open, posts, roof; and what stands in it
    ...posts.map(([x, z]) => box(x - .13, x + .13, y, f - .28, z - .13, z + .13)), box(w, e, f - .28, f, n, o, 'floor'),
    box(w, w + t, f, f + sill + .05, n + t, o), box(e - t, e, f, f + sill + .05, n, o), box(w, e, f, f + sill + .05, o - t, o), box(STAIR.east, e, f, f + sill + .05, n, n + t), box(w - .5, e + .5, f + eaves, f + eaves + .5, n - .6, o + .6),
    box(DESK.x - .5, DESK.x + .32, f, f + DESK.high, DESK.z - .95, DESK.z + .95), box(LEVERS.x - .95, LEVERS.x + .85, f, f + 1.1, LEVERS.z - .22, LEVERS.z + .22), box(STOVE.x - .28, STOVE.x + .28, f, f + .75, STOVE.z - .28, STOVE.z + .28),
    // the stair, each step down to a hand under the one before it, and its two railings, one piece for two steps
    ...Array.from({ length: STEPS.n }, (_, i) => box(STAIR.west + .04, STAIR.east - .04, y + (i + 1) * STEPS.rise - .3, y + (i + 1) * STEPS.rise, STAIR.foot + i * STEPS.run, STAIR.foot + (i + 1) * STEPS.run, 'floor')),
    ...[STAIR.west + .03, STAIR.east - .03].flatMap((x) => Array.from({ length: STEPS.n / 2 }, (_, i) => box(x - .03, x + .03, y + 2 * i * STEPS.rise, y + (2 * i + 2) * STEPS.rise + 1.02, STAIR.foot + 2 * i * STEPS.run, STAIR.foot + (2 * i + 2) * STEPS.run))),
    ...guards(),
  ];
}
