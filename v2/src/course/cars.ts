// The two cars the rides run with for now: plain floors with rails, open to the sky, so the camera sees in.
import type { BoxCol } from '../core/physics';
import type { CarShape } from '../core/rides';

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz });
/** half the height of a rail, and half its thickness: waist high, so a jump clears it */
const R = 0.55, T = 0.05;

/** the gap between a car's floor and a landing's edge */
export const GAP = 0.1;

/** a cage 3 m square. Doors: 0 at -z, 1 at -x, 2 at +x; the back is closed. */
export const CAGE: CarShape = {
  hx: 1.5, hz: 1.5,
  boxes: [box(0, -0.06, 0, 1.5, 0.06, 1.5), box(0, R, 1.45, 1.5, R, T)],
  doors: [box(0, R, -1.45, 1.5, R, T), box(-1.45, R, 0, T, R, 1.4), box(1.45, R, 0, T, R, 1.4)],
};

/** an open tram car 9 m long, a 2 m door in the middle of each side. Doors: 0 at +x (its left), 1 at -x. */
export const TRAM: CarShape = {
  hx: 1.5, hz: 4.5,
  boxes: [
    box(0, -0.1, 0, 1.5, 0.1, 4.5), box(0, R, 4.45, 1.5, R, T), box(0, R, -4.45, 1.5, R, T),
    ...[-1, 1].flatMap((s) => [-1, 1].map((e) => box(s * 1.45, R, e * 2.75, T, R, 1.75))),
  ],
  doors: [box(1.45, R, 0, T, R, 1), box(-1.45, R, 0, T, R, 1)],
  // (as long as the train is, car for car: nobody's foot finds the gap between two)
  lid: box(0, 2.97, 0, 1.55, 0.08, 4.8),
};
