// Where things lie in the noodle makers' yard, between the round tower and the arches in the east: the end of the market, where what is eaten there is made. City metres.
// White noodles hang on frames as long as he is tall, and he walks between them as between curtains.
import { STREET } from '../riverside/where';
import type { House, P } from '../lantern-yard/where';

export const Y = STREET + .03;
const house = (x: number, z: number, hx: number, hz: number, yaw: number, top: number): House => ({ x, z, hx, hz, yaw, top });
export const HOUSES = {
  market: house(17.86, -97.01, 4.84, 4.48, -.1, 79), kitchen: house(29.7, -95.6, 4.9, 4.4, .1, 73), north: house(36.5, -107.9, 4.27, 4.5, 0, 88), far: house(39.6, -119.4, 4.82, 3.65, 0, 73), mid: house(41.5, -95.1, 5.02, 4.03, -.1, 73),
  tall: house(39.4, -84.9, 4.09, 4.46, 0, 88), east: house(33.1, -75.6, 5.8, 4.1, -.1, 76), south: house(42.4, -65, 4.9, 3.3, .07, 79),
  /** two pump houses of bare concrete, three metres high */ pumps: house(48, -112, 4.11, 3.2, .035, 67), gauge: house(51, -84, 4.11, 3.2, .21, 67),
} as const;
/** the piers of the arches in the east: their middles, and how thick they are */
export const PIERS: readonly P[] = [[57.02, -93.97], [57.87, -85.05], [59.4, -75.81]], PIER = 1.4;
/** the wall behind the arches: its face, from north to south */ export const WALL: readonly P[] = [[59.9, -94.3], [60.3, -88], [61.4, -80.6], [62.5, -74.6], [63.9, -67.6]];
/** a frame of noodles: how wide, how high its upper stick hangs, how long the noodles are, and how thick the poles stand */
export const RACK = { wide: 1.9, up: 2.12, long: 1.62, deep: .34 } as const;
/** the frames: middle and turn (degrees; 90: one passes on its left and right going north or south). `sways`: in the yard's middle, where wind comes through */
export interface Frame { x: number; z: number; turn: number; sways?: true }
const between = ([ax, az]: P, [bx, bz]: P, ts: readonly number[]): Frame[] => ts.map((t) => ({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, turn: Math.atan2(bx - ax, bz - az) * 180 / Math.PI - 90 }));
export const FRAMES: readonly Frame[] = [
  // the curtains: five rows across the way from the west, with a passage through their middle and a broad one along their southern end
  ...[43.6, 45.9, 48.2, 50.5, 52.8].flatMap((x): Frame[] => [{ x, z: -107.2, turn: 90, sways: true }, { x, z: -103.6, turn: 90, sways: true }]),
  // in the arches, before their lamps: each arch has its curtain, and a way in beside it
  ...between(PIERS[0]!, PIERS[1]!, [.29, .51]), ...between(PIERS[1]!, PIERS[2]!, [.29, .51, .73]), { x: 60.7, z: -72.6, turn: -70 },
  // under the round tower
  { x: 25.8, z: -115, turn: 0 }, { x: 28.2, z: -115, turn: 0 }, { x: 24.6, z: -112.2, turn: 0 }, { x: 27, z: -112.2, turn: 0 }, { x: 29.4, z: -112.2, turn: 0 },
  // and a few by the southern way in
  { x: 42.6, z: -74.4, turn: 90 }, { x: 45, z: -74.4, turn: 90 },
];
/** tables of the makers: where, the turn (whoever works there stands at its -z), and what lies on it */
export const TABLES: readonly (readonly [x: number, z: number, turn: number, has: 'dough' | 'coils' | 'flour'])[] = [[50.2, -97.4, 0, 'dough'], [54, -94.5, -90, 'coils'], [49.2, -93, 180, 'flour'], [30.2, -106.6, 90, 'coils']];
/** two men pull a rope of dough out between them: from hand to hand */
export const PULL = { a: [52.3, -90.3], b: [55.4, -91.1], up: 1.18 } as const;
/** the great pot over its fire, and a smaller one: where, and how wide */
export const POTS: readonly (readonly [x: number, z: number, r: number])[] = [[53.7, -98.6 + 1.1, .62], [47.9, -98.2, .42]];
/** lamps behind the noodles: they hang low, so that the light comes through (x, height over the paving, z) */
export const GLOWS: readonly (readonly [x: number, up: number, z: number])[] = [[44.75, 2.5, -107.2], [47.05, 2.5, -103.6], [49.35, 2.5, -107.2], [51.65, 2.5, -103.6], [58.9, 2.5, -90], [59.9, 2.5, -80.6], [61.6, 2.5, -72], [27, 2.7, -113.6], [43.8, 2.7, -74.4]];
/** the fences where the yard ends */
export const FENCES: readonly (readonly [P, P])[] = [[[23.2, -118.2], [34.8, -118]], [[35.2, -115.7], [35.2, -112.4]], [[40.8, -110.4], [43.9, -110.2]], [[52.1, -110.4], [55.4, -110.4]], [[55.4, -110.4], [55.4, -100.9]], [[55.6, -98.7], [56.2, -95.3]], [[58.4, -94.2], [60.2, -94.2]], [[54.8, -59.4], [55.6, -67.6]], [[55.6, -67.6], [64, -67.6]]];
