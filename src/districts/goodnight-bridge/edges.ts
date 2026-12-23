// Where a jump ends on Goodnight Bridge. A leap over the railing into the net is meant; past the net it is 88 m down to the square. So the unseen edge (core/physics.ts,
// `edge`) stands over the net's outer rim, and over the railing itself only where no net hangs: over the giant screen and beside the way to the White Wards.
// It holds him on foot. With the rope or the umbrella he gets through, and from outside he always comes in.
// And what shuts the hall in the east as long as the street behind it is shut: the show's painted flats, put away side by side between the last frame's fins.
import type { Block } from '../../look/kit/block';
import { p, plain } from '../../look/things/make';
import { bridgeEast } from '../goodnight-bridge-east/open';
import { flat } from './stair';
import { COVERED, DECK, FIN, FRAMES, MID, NET, NETS, RAILS, RAIL_HIGH, WARDS, type Rail } from './where';

export interface Edge { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw?: number; edge: 1 | -1 }
/** m over the deck: higher than anything he gets onto here, and a leap from there */
const HIGH = 24, OUT = NET.out + .3;
/** upright from `low` to HIGH over the deck; `edge` is the side of its z, or with `end` of its x, where the drop is */
const over = (x: number, q: number, half: number, low: number, edge: 1 | -1, end = false): Edge => ({ x, y: DECK + (low + HIGH) / 2, z: MID + q, hx: half, hy: (HIGH - low) / 2, hz: .06, ...(end ? { yaw: Math.PI / 2 } : {}), edge });
/** the railing where no net hangs under it: [side, from x, to x] */
export const bare = (rails: readonly Rail[] = RAILS, nets: readonly Rail[] = NETS): (readonly [side: 1 | -1, x0: number, x1: number])[] => rails.flatMap(({ side, x0, x1 }) => { let left: [number, number][] = [[x0, x1]]; for (const n of nets) if (n.side === side) left = left.flatMap(([a, b]): [number, number][] => (n.x1 <= a || n.x0 >= b ? [[a, b]] : [[a, n.x0], [n.x1, b]])).filter(([a, b]) => b - a > .05); return left.map(([a, b]) => [side, a, b] as const); });
/** over railings with no net under them */
export const overRails = (rails?: readonly Rail[], nets?: readonly Rail[]): Edge[] => bare(rails, nets).map(([side, x0, x1]) => over((x0 + x1) / 2, side * 9.95, (x1 - x0) / 2 + .1, RAIL_HIGH, side));
export function edges(): Edge[] {
  const rim = NET.rim - NET.down, mid = (NET.from + OUT) / 2;
  return [
    ...NETS.flatMap(({ side, x0, x1 }) => [over((x0 + x1) / 2, side * OUT, (x1 - x0) / 2 + .1, rim, side), over(x0, side * mid, (OUT - NET.from) / 2 + .1, rim, -1, true), over(x1, side * mid, (OUT - NET.from) / 2 + .1, rim, 1, true)]),
    ...overRails(),
    // over the mouth of the covered way: its roof is no place to walk
    over(WARDS.x, WARDS.q + .2, WARDS.half + .3, COVERED.high, -1),
  ];
}
/** where the flats stand, off the middle line: between the last frame's fins, and on the walks outside them */
const FLATS: readonly (readonly [number, number])[] = [[-9.75, -8.2], ...(bridgeEast() ? [] : [[-3.86, -1.3], [-1.26, 1.28], [1.32, 3.86]] as const), [8.2, 9.75]], X = FRAMES.at(-1)! - .1, TALL = FIN.beam - DECK - .06;
export const EASTERN = FLATS.map(([q0, q1], i) => ({ x: X - (i % 2) * .07, q0, q1, high: TALL }));
export function flatsAway(b: Block): void {
  EASTERN.forEach(({ x, q0, q1, high }, i) => { b.at([x, DECK, MID + q0], -90, () => { flat(b.walls, 0, q1 - q0, high, 60 + i * 5); }); });
  // a rail across them, so that the wind does not take them, and a work lamp on it
  if (!bridgeEast()) b.walls.box([X - .22, DECK + 2.62, MID - 3.88], [X - .15, DECK + 2.76, MID + 3.88], p('wood-planks', [1.1, .8, .5], { grime: .6 }), { bevel: .01 });
  b.walls.box([X - .5, DECK + 4.5, MID - .16], [X - .24, DECK + 4.68, MID + .16], plain([1, .76, .42], { glow: .85 }), { bevel: .05 }); b.walls.lamp({ at: [X - .8, DECK + 4.3, MID], colour: [1, .74, .44], power: 80, reach: 10, kind: 'lamp' });
}
export const flatStops = (): Omit<Edge, 'edge'>[] => [[-9.75, -8.2], ...(bridgeEast() ? [] : [[-3.9, 3.9]]), [8.2, 9.75]].map(([a, b]) => ({ x: X, y: DECK + TALL / 2, z: MID + (a! + b!) / 2, hx: .16, hy: TALL / 2, hz: (b! - a!) / 2 }));
