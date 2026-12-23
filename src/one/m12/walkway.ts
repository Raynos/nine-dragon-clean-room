// The walkway between the three great wheels, in numbers: the fight's ground (yip.ts), and what the nave (nave.ts) is built round. Metres, y 0 its iron floor.
// He comes in from +z, by the back door; the double doors are at -z. In the city it lies half a turn round: x = -64.05 - x, z = -75 - z, floor y 7.2 (First Station).
import type { Vec } from '../../core/hook';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** `hx` half its width; `near` the back door's end, `far` the doors; `at` where she stands, `doors` where she stops the ball; `piers` their middles along it, each 3.6 m
 *  square, on both sides. The wheels stand on its one side, 30 m tall, in the gaps between the piers, and their arms come through a slot of its floor */
export const WALK = {
  hx: 2.75, near: 14, far: -16, at: V(0, 0, 2.5), doors: V(0, 0, -13.4), piers: [10.75, 2.25, -6.25, -14.75], pier: 3.6,
  gaps: [{ z: 6.5, from: 0 }, { z: -2, from: 0.35 }, { z: -10.5, from: 0.7 }].map(({ z, from }) => ({ at: V(0, 0, z), aside: -11.4, up: 3, r: 15, arms: 12, every: 3.4, from })),
} as const;
