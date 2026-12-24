// What joins the city's floors in this hall, for good: plates flush with them, solid and not drawn. Whoever feels the enemies' floors (src/zone/city/bake.ts) needs them too.
import type { Solid } from '../../core/place';
import { DOORS, FLIGHTS, FLOOR, HALL, REEL, STAIR_X as X, STANDING } from './where';

/** from x to x, from z to z */
const PLATES = [
  // a slot of 1.2 m right across the way to the doors, and a slit behind it at z -46.2
  [-71.7, -63.3, -46.6, -43.7],
  // a slit of a few centimetres along the outer side of each row of piers: he doesn't notice it, a ray falls through, and the gang couldn't cross
  [-75.6, -74.8, HALL.z0, HALL.z1], [-60.2, -59.4, HALL.z0, HALL.z1],
  // the same slit across the hall before the warm wall: whoever came in there was on no way to the tables
  [-63.3, HALL.x1 - 0.1, -0.5, 1.6],
  // the nave, whose slabs meet with the same slits right across it (x -61.3, -51.8 and -48.8)
  [-70, -36, -58.5, -46.2],
  // the sill under the captain's doors: between this floor and the wheels' lay a slot of a metre, 3 m deep, and no arrow led out of the wheels' hall once its doors were open (the leaves turn a hand's breadth over it)
  [DOORS.x - DOORS.half, DOORS.x + DOORS.half, -59.5, -58.45],
] as const;
export const plates = (): Solid[] => PLATES.map(([x0, x1, z0, z1]) => ({ x: (x0 + x1) / 2, y: FLOOR - 0.25, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: 0.25, hz: (z1 - z0) / 2, tone: 'floor' }));
/** the drum of wire in the nave */
export const drum = (): Solid => ({ x: REEL[0], y: FLOOR + 0.6, z: REEL[1], hx: 0.35, hy: 0.6, hz: 0.55, tone: 'wall' });
/** The two flights behind the warm wall as slopes along the edges of their steps, for the feeling alone: it asks for the floor every half metre, and three steps between two of its points were more than it climbs */
const slopes = (): Solid[] => FLIGHTS.map(({ z, y, n, rise }): Solid => { const long = 0.3 * n, high = rise * n, lean = Math.atan2(high, long), half = Math.hypot(long, high) / 2; return { x: X, y: y + high / 2 - 0.05 * Math.cos(lean) + 0.01, z: z - 0.3 + long / 2 + 0.05 * Math.sin(lean), hx: 1.2, hy: 0.05, hz: half, tone: 'floor', rot: { x: -Math.sin(lean / 2), y: 0, z: 0, w: Math.cos(lean / 2) } }; });
/** for the feeling: the plates, and what stands on them, so that nobody tries to walk through it (the hall brings that itself, dressing.ts) */
export const floors = (): Solid[] => [...plates(), ...slopes(), drum(), ...STANDING.map(([x, z, hx, high, hz]): Solid => ({ x, y: FLOOR + high / 2, z, hx, hy: high / 2, hz, tone: 'wall' }))];
