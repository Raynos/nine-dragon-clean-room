// Where everything of the last street stands (mission 9), in metres, y up: for whoever builds it, lights it or plays on it.
import type { Vec } from '../../core/hook';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const STEPS = 24, RISE = 0.17, RUN = 0.34;
/** half the street's width and where it begins; the gate, its opening and the post one winds at; the stair's foot, and the steel door; her door; the balcony */
export const STREET = {
  half: 4, from: 24, gate: 0, open: 1.2, high: 2.3, post: V(1.75, 0, 0.75), top: -0.5, foot: V(0, -STEPS * RISE, -0.5 - STEPS * RUN), steel: -0.5 - STEPS * RUN - 6.5, tall: 3.2, door: V(-3.7, 0, 11), rail: V(0, 6, 40), family: V(-2.6, 0, 7.4), /** her tables on their sides across the street, from the left wall as far as x (m) */ tables: { z: 8.4, to: 3, high: 0.86, thick: 0.42 },
} as const;
