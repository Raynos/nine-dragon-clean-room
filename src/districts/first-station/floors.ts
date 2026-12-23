// What joins the city's floors in this hall, for good: plates flush with them, solid and not drawn. Whoever feels the enemies' floors (src/zone/city/bake.ts) needs them too.
import type { Solid } from '../../core/place';
import { FLOOR, HALL, REEL, STANDING } from './where';

/** from x to x, from z to z */
const PLATES = [
  // a slot of 1.2 m right across the way to the doors, and a slit behind it at z -46.2
  [-71.7, -63.3, -46.6, -43.7],
  // a slit of a few centimetres along the outer side of each row of piers: he doesn't notice it, a ray falls through, and the gang couldn't cross
  [-75.6, -74.8, HALL.z0, HALL.z1], [-60.2, -59.4, HALL.z0, HALL.z1],
  // the nave, whose slabs meet with the same slits right across it (x -61.3, -51.8 and -48.8)
  [-70, -36, -58.5, -46.2],
] as const;
export const plates = (): Solid[] => PLATES.map(([x0, x1, z0, z1]) => ({ x: (x0 + x1) / 2, y: FLOOR - 0.25, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: 0.25, hz: (z1 - z0) / 2, tone: 'floor' }));
/** the drum of wire in the nave */
export const drum = (): Solid => ({ x: REEL[0], y: FLOOR + 0.6, z: REEL[1], hx: 0.35, hy: 0.6, hz: 0.55, tone: 'wall' });
/** for the feeling: the plates, and what stands on them, so that nobody tries to walk through it (the hall brings that itself, dressing.ts) */
export const floors = (): Solid[] => [...plates(), drum(), ...STANDING.map(([x, z, hx, high, hz]): Solid => ({ x, y: FLOOR + high / 2, z, hx, hy: high / 2, hz, tone: 'wall' }))];
