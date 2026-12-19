// The two cars the rides run with for now: plain floors with rails, open to the sky, so the camera sees in.
import type { BoxCol } from '../core/physics';
import { turn } from '../core/physics';
import type { CarShape } from '../core/rides';
import { BENCH, benches, CAB, CARS, CEILING, COUPLING, DOOR, DRUM, HALF, PLATE, PORTAL, WALL } from './car-plan';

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

// ---------------------------------------------------------------- the city's train (car-plan.ts): walls to the ceiling all round, and a way through from car to car
const X = HALF.x, Z = HALF.z, between = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): BoxCol => box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2);
const FLOOR_TOP = [0, -0.02] as const;
/** The end where it meets the next car: a wall with a way through, half a round plate about the coupling, and half of a canvas drum. On the
 *  sharpest bend (55 degrees from car to car) the two halves leave 0.47 m open on the outer side, too little for a body, and 0.89 m to walk through. */
function through(e: 1 | -1): BoxCol[] {
  const at = e * COUPLING, top = FLOOR_TOP[e > 0 ? 0 : 1], r = DRUM + 0.025;
  return [
    ...([1, -1] as const).map((s) => between(s * PORTAL.clear, s * X, 0, CEILING, e * (Z - WALL), e * Z)), between(-PORTAL.clear, PORTAL.clear, PORTAL.high, CEILING, e * (Z - WALL), e * Z),
    ...[0, 30, 60].map((a): BoxCol => ({ ...box(0, top - 0.1, at, PLATE * 0.72, 0.1, PLATE * 0.72), rot: turn('y', (a * Math.PI) / 180) })),
    // (angles from the way to the next car)
    ...([1, -1] as const).flatMap((s) => [89, 107].map((a): BoxCol => { const t = (a * Math.PI) / 180, x = s * Math.sin(t), z = e * Math.cos(t); return { ...box(x * r, CEILING / 2, at + z * r, 0.025, CEILING / 2, 0.13), rot: turn('y', Math.atan2(x, z) - Math.PI / 2) }; })),
    between(-DRUM, DRUM, CEILING - 0.1, CEILING, e * Z, at),
  ];
}
const cabin = (e: 1 | -1): BoxCol[] => [between(-X, X, 0, CEILING, e * CAB.from, e * CAB.to), between(-X + 0.1, X - 0.1, -0.2, CEILING, e * CAB.to, e * CAB.nose)];
/** a bench is solid to the ceiling, from its post to the wall: nobody walks through the knees of who sits there, or stands on the seat. Who sits down is drawn there (game/aboard.ts) */
const seated = (cab: 1 | -1 | 0): BoxCol[] => benches(cab).map(({ side, end, z }) => between(side * (BENCH.in - 0.03), side * (X - WALL), 0, CEILING, end * BENCH.board[0], end * (z[1] + 0.2)));

/** Doors: 0 at +x (its left), 1 at -x. */
export const CARRIAGE: CarShape = {
  hx: X, hz: Z, slide: DOOR.slide, lid: TRAM.lid,
  boxes: [
    box(0, -0.1, 0, X, 0.1, Z), between(-X, X, CEILING, CEILING + 0.1, -Z, Z),
    ...([1, -1] as const).flatMap((s) => [...([1, -1] as const).map((e) => between(s * (X - WALL), s * X, 0, CEILING, e * DOOR.half, e * Z)), between(s * (X - WALL), s * X, DOOR.high, CEILING, -DOOR.half, DOOR.half)]),
  ],
  doors: ([1, -1] as const).map((s) => between(s * (X - WALL), s * X, 0, DOOR.high, -DOOR.half, DOOR.half)),
  own: CARS.map(({ cab }) => [...seated(cab), ...([1, -1] as const).flatMap((e) => (e === cab ? cabin(e) : through(e)))]),
};
