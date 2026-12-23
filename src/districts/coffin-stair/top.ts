// What holds him at the top of the coffin stair, 37 m over the ledge: there is no storey over the street at 250 and the last flights, and with a sprint and two leaps he came over the city's low parapets.
import type { Solid } from '../../core/place';

type Flat = readonly [x: number, z: number];
/** a place between the sides */ const INSIDE: Flat = [-129, -39];
/** the drops round it, from the street's floor or the landing under it upwards: along the gorge, on the side of Coffin Row, and on The Well's side as far as Kitchen Line's railing */
const SIDES: readonly (readonly [from: Flat, to: Flat, low: number])[] = [[[-119.98, -37.17], [-127.87, -29.25], 251.1], [[-119.98, -37.17], [-131.5, -48.65], 247.3], [[-127.87, -29.25], [-138.4, -39.75], 251.1]];
/** and at the lower end, along the edge of The Well's deck, from the steel stair's railing to its corner: 31 m over the ledge */
const DECK: readonly Flat[] = [[-141.4, -27.1], [-146.9, -29], [-149.3, -31.2]], ONDECK: Flat = [-146, -24];
/** and over both railings of the steel stair, for whoever runs up the wall beside it first */
const STEEL: readonly (readonly [Flat, Flat])[] = [[[-131.2, -32.15], [-141.6, -27.35]], [[-127.7, -29.4], [-139.95, -23.75]]], ONSTEEL: Flat = [-134.7, -28.3];
const HIGH = 262;
/** unseen, and for him on foot alone (src/core/physics.ts, `edge`) */
const wall = ([ax, az]: Flat, [bx, bz]: Flat, low: number, top: number, inside: Flat): Solid => {
  const t = Math.atan2(-(bz - az), bx - ax) / 2, x = (ax + bx) / 2, z = (az + bz) / 2, out = (x - inside[0]) * Math.sin(2 * t) + (z - inside[1]) * Math.cos(2 * t);
  return { tone: 'wall', x, y: (low + top) / 2, z, hx: Math.hypot(bx - ax, bz - az) / 2 + .1, hy: (top - low) / 2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, edge: out > 0 ? 1 : -1 };
};
export const topEdges = (): Solid[] => [...SIDES.map(([a, b, low]) => wall(a, b, low, HIGH, INSIDE)), ...DECK.slice(1).map((b, i) => wall(DECK[i]!, b, 212.1, 222, ONDECK)), ...STEEL.map(([a, b]) => wall(a, b, 216, 229, ONSTEEL))];
