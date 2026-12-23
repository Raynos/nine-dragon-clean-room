// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the public stair from the gorge's street at 211 up to the ring road, 39 m, and the homes beside it.
import type { P3 } from '../../look/towers/clothe';
import type { Box } from '../../zone/city/district';
import { bake as dress, type CityFile } from '../station-road/bake';

/** one piece of the stair, by which its group is found: the homes beside its flights */
const STAIR = [75.97, 220.6, -107.21] as const;
/** from the street the stair begins on to over the railings of the ring road */
const CLIMB: Box = { min: { x: 62.5, y: 207, z: -114.6 }, max: { x: 88.5, y: 252.2, z: -93.4 } };
export function bake(city: CityFile) {
  const [nx, ny, nz] = STAIR, at = city.pieces.filter(({ kind, c: [x, y, z] }) => kind === 'shell' && Math.hypot(x - nx, y - ny, z - nz) < .4)[0]; if (!at) throw new Error('the city has no homes at the Hum stair any more');
  // one looks at it from its own landings, from Hum Street, and from the ring road
  const eyes = city.pieces.filter((p) => p.g === at.g && p.kind === 'slab' && p.c[1] > 210 && p.c[1] < 251).map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  return dress(city, { climb: [at.c], stairs: [at.c], only: [at.c], hidden: [], climbs: [CLIMB], eyes: [...eyes, [78, 217, -118], [92, 252, -82]], reach: 60, low: 210, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the Hum stair', dice: 2411 });
}
