// What one stands on and walks round up here, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { laneAlong } from '../../ground/feel';
import { FLIGHTS, LAND, UP, on, walk } from './plan';
import { ground } from './shapes';

export const floors = (): Solid[] => ground();
/** the five stairs are 1.2 m wide and stand askew to the grid: without this no two storeys were joined */
const flights = FLIGHTS.flatMap(({ n, x, y, z }) => { const d = walk(n); return laneAlong(on(d, x[0], z, y[0] - UP), on(d, x[1], z, y[1] - UP)); });
/** and the half landing of the first one, 1.3 m deep, from the foot of one flight round to the other: there the arrow knew no way on */
const half = ((): typeof flights => { const d = walk(LAND.n), at = (x: number, z: number): ReturnType<typeof on> => on(d, x, z, LAND.y - UP), [a, b] = [FLIGHTS[0]!, FLIGHTS[1]!], x = -3.8; return [[at(a.x[1], a.z), at(x, a.z)], [at(x, a.z + .2), at(x, b.z - .2)], [at(x, b.z), at(b.x[0], b.z)]].flatMap(([p, q]) => laneAlong(p!, q!)); })();
export const lanes = [...flights, ...half];
