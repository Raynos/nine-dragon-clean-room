// Nobody leaves the square by a plain jump: over every rail at its outer rim stands an unseen edge that holds him on foot, and him alone (src/core/physics.ts, `edge`).
// On a rope or under the umbrella he goes as he likes. The opening in the middle has none: it is 24 m down to the market's floor, which hurts and does not kill, and stairs lead up again.
import type { Solid } from '../../core/place';
import { FLOOR, NECK, WELL } from './plan';

type P2 = readonly [x: number, z: number];
/** how high it stands over the deck, m: two jumps and a dash under his feet */ const HIGH = 9;
/** the strip outside the terrace in the east, with its rail at the outer end: x of that, and from where to where (z) */ export const LEDGE = { x: 33.9, z0: 145.3, z1: 148.4 } as const;
/** the side alleys' rails: their x, and from where to where they run */ export const ALLEYS = [{ x: -30.05, z0: 83.1, z1: 143.2 }, { x: 32.05, z0: 83.1, z1: 145.3 }] as const;
/** From the western alley's rail to the one at the terrace's end 1.7 m stood open over the rock: the middle of the piece between them, half its length, its turn (degrees) */
export const CORNER = { x: -30.2, z: 144.06, half: .87, turn: 80 } as const;
/** from a to b; the drop lies to the right of whoever goes that way (1), or to the left */
const over = ([ax, az]: P2, [bx, bz]: P2, right: 1 | -1, low = FLOOR, high = FLOOR + HIGH): Solid => { const yaw = Math.atan2(-(bz - az), bx - ax); return { tone: 'wall', x: (ax + bx) / 2, y: (low + high) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + .06, hy: (high - low) / 2, hz: .06, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, edge: right }; };
export function guards(): Solid[] {
  const [w, e] = ALLEYS, north = 83.1, line = (right: 1 | -1, ...at: P2[]): Solid[] => at.slice(1).map((b, i) => over(at[i]!, b, right)), [first] = NECK, end = NECK.at(-1)!;
  return [
    // the north rim up to the gate, down one side of the lookout, across its tip and up the other
    ...line(-1, [w.x, north], [-12.7, north], [-12.7, first[3]], [first[0] + .05, first[3]], ...NECK.flatMap(([x0, , z0, z1]): P2[] => [[x0 + .05, z1], [x0 + .05, z0]]), [end[1] - .05, end[2]], ...[...NECK].reverse().flatMap(([, x1, z0, z1]): P2[] => [[x1 - .05, z0], [x1 - .05, z1]]), [-5.3, first[3]], [-5.3, north], [e.x, north]),
    // the east side down to the terrace and round the strip beside the bridge
    ...line(-1, [e.x, north], [e.x, e.z1], [LEDGE.x, LEDGE.z0], [LEDGE.x, LEDGE.z1]),
    // the west side, and the terrace's end over the rock
    ...line(1, [w.x, north], [w.x, w.z1], [-30.15, 144.9], [-31.5, 146.9], [-32.9, 147.5]),
    // the stair to the Night Market: its landings' outer side, and the gap between its flights
    over([19.5, 85.7], [19.5, 92.3], -1, 226, FLOOR - .2), over([13.45, 88.3], [13.45, 89.7], -1, 226, FLOOR - .2),
  ];
}
