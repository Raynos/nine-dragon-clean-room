// The public stair up the gorge's west wall, from the coffin makers' street (206) to the north road (250): stair, homes and lift tower are the city's own (878defec). It had no way on to it from
// their street, only a landing 10 m further and 3 m higher, with a family's bay window between. Ours: a terrace before the lift tower, iron steps round the outside of that window, the
// railings that the city's landings lack, and the lamps.
import type { Solid } from '../../core/place';
import type { Flights } from '../station-road/stair';
import told from './stair.json';
import { DECK, LANDS, LOW, STEPS, TERRACE, TOP } from './where';

export type P3 = readonly [x: number, y: number, z: number];
const all = told as unknown as Flights;
/** the parapet of the landing at 209 towards the gorge: there the steps come up, and it is made anew with a gap */ const PARAPET = { x: -81.75, y: 209.72 } as const;
/** the stair as it is drawn: the city's pieces */ export const FLIGHTS: Flights = { ...all, beams: all.beams.filter(([ax, ay, , bx]) => !(Math.abs(ay! - PARAPET.y) < .1 && Math.abs(ax! - PARAPET.x) < .15 && Math.abs(bx! - PARAPET.x) < .15)) };
export const HIGH = 1.1;
/** the wide landings over the gorge, and the narrow ones between them, with the underside over them: x, y, z, top */
const WIDE = [215, 232.5, 250] as const, NARROW = [209.17, 220.83, 226.67, 238.33, 244.17] as const, BACK = [212.09, 217.91, 223.75, 229.59, 235.41, 241.25, 247.09] as const;
export const LANDINGS: readonly (readonly [number, number, number, number])[] = [...WIDE.map((y) => [-81.2, y + .05, -189.8, y + 5.2] as const), ...NARROW.map((y) => [-82.6, y + .05, -189.3, y + 3.2] as const), ...BACK.map((y) => [-90.6, y + .05, -189.1, y + 5.2] as const)];
/** what is laid there: floors at one height, x0 to x1 and z0 to z1 */ const FLOORS = [[TERRACE.x0, TERRACE.x1, TERRACE.z0, TERRACE.z1, LOW], [STEPS.x0, STEPS.x1, STEPS.z1 - .02, TERRACE.z0 + .02, LOW], [DECK.x0, DECK.x1, DECK.z0, DECK.z1, LANDS]] as const;
/** a tread: its far and its near edge, and its height */ export const TREADS: readonly (readonly [z0: number, z1: number, y: number])[] = Array.from({ length: STEPS.many }, (_, i) => { const d = (STEPS.z1 - STEPS.z0) / STEPS.many; return [STEPS.z0 + i * d, STEPS.z0 + (i + 1) * d, LANDS - (i + 1) * (LANDS - LOW) / (STEPS.many + 1)] as const; });
export const LAID = FLOORS;
/** at the head, on the slab towards the north road: x, z, turn */ export const ROAD_LAMPS = [[-85.6, -185.1, 0], [-94.9, -179.9, 180]] as const;
/** railings, from post to post along the edge: also on the slope */
export const RAILS: readonly (readonly P3[])[] = [
  // round the deck and down the steps to the terrace, on the gorge's side; and between the steps and the bay window
  [[-81.75, LANDS, -192.85], [-81.75, LANDS, DECK.z0], [DECK.x1, LANDS, DECK.z0], [DECK.x1, LANDS, DECK.z1], [STEPS.x1, LOW, STEPS.z1], [TERRACE.x1, LOW, TERRACE.z0], [TERRACE.x1, LOW, -176.15], [-78.5, LOW, -176.15]],
  [[DECK.x0, LANDS, DECK.z1], [STEPS.x0, LANDS, DECK.z1], [STEPS.x0, LOW, STEPS.z1], [STEPS.x0, LOW, TERRACE.z0], [TERRACE.x0, LOW, TERRACE.z0], [TERRACE.x0, LOW, -176.3]],
  // a gap beside the lift's head
  [[-91.4, TOP, -178.92], [-89.3, TOP, -178.92]],
  // the open ends of the wide landings, which the city left without
  ...WIDE.flatMap((y): P3[][] => [[[-83.6, y, -193], [-78.72, y, -193]], [[-83.2, y, -178.85], [-78.4, y, -178.85]]]),
];
/** the same edges as something solid: pieces of half a metre on a slope */
const fence = ([ax, ay, az]: P3, [bx, by, bz]: P3): Solid[] => {
  const long = Math.hypot(bx - ax, bz - az), n = Math.abs(by - ay) < .01 ? 1 : Math.ceil(long / .5), turn = Math.atan2(-(bz - az), bx - ax) / 2;
  return Array.from({ length: n }, (_, i): Solid => { const t = (i + .5) / n, low = ay + (by - ay) * (by < ay ? (i + 1) / n : i / n); return { tone: 'wall', x: ax + (bx - ax) * t, y: low + (HIGH + Math.abs(by - ay) / n) / 2, z: az + (bz - az) * t, hx: long / n / 2 + .02, hy: (HIGH + Math.abs(by - ay) / n) / 2, hz: .05, rot: { x: 0, y: Math.sin(turn), z: 0, w: Math.cos(turn) } }; });
};
/** what else stands on the terrace: the soup woman's counter, two stools of boxes, the board's posts */ export const COUNTER = [-82.2, -178.2, 90] as const, CRATES = [[-78.3, -176.75, 4, 5], [-82.5, -176.6, 88, 9]] as const, BOARD = [-82.86, -177.1] as const;
export const solids = (): Solid[] => [
  ...FLOORS.map(([x0, x1, z0, z1, y]): Solid => ({ tone: 'floor', x: (x0 + x1) / 2, y: y - .1, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: .1, hz: (z1 - z0) / 2 })),
  ...TREADS.map(([z0, z1, y]): Solid => ({ tone: 'floor', x: (STEPS.x0 + STEPS.x1) / 2, y: y - .1, z: (z0 + z1) / 2, hx: (STEPS.x1 - STEPS.x0) / 2, hy: .1, hz: (z1 - z0) / 2 + .01 })),
  ...RAILS.flatMap((way) => way.slice(1).flatMap((b, i) => fence(way[i]!, b))),
  { tone: 'wall', x: COUNTER[0], y: LOW + .5, z: COUNTER[1], hx: .45, hy: .5, hz: 1.2 }, ...ROAD_LAMPS.map(([x, z]): Solid => ({ tone: 'wall', x, y: TOP + 1.6, z, hx: .12, hy: 1.6, hz: .12 })), ...CRATES.map(([x, z]): Solid => ({ tone: 'wall', x, y: LOW + .55, z, hx: .28, hy: .55, hz: .25 })),
];
export { TOP };
