// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the narrow iron stair from the Hanging Village's topmost gallery up to 400, and the public stair from there up to Engine Row with its homes.
import type { P3 } from '../../look/towers/clothe';
import type { Box } from '../../zone/city/district';
import { bake as dress, type CityFile } from '../station-road/bake';

/** a home on the public stair, by which its group is found */
const HOME = [-217.26, 407.91, -185.47] as const;
/** the narrow stair (its landings and flights lie turned by a quarter, and are measured as if they didn't); and the public one, up to Engine Row's own rail */
const NARROW: Box = { min: { x: -184, y: 361.9, z: -173.9 }, max: { x: -173.6, y: 400.2, z: -161.8 } }, PUBLIC: Box = { min: { x: -225.1, y: 399, z: -192.5 }, max: { x: -206, y: 452, z: -172.5 } };
export function bake(city: CityFile) {
  const inNarrow = ([x, y, z]: readonly [number, number, number]): boolean => x > NARROW.min.x && x < NARROW.max.x && y > NARROW.min.y && y < NARROW.max.y && z > NARROW.min.z && z < NARROW.max.z;
  const home = city.pieces.find(({ kind, c: [x, y, z] }) => kind === 'shell' && Math.hypot(x - HOME[0], y - HOME[1], z - HOME[2]) < .4), landings = city.pieces.filter((p) => p.kind === 'slab' && inNarrow(p.c)); if (!home || landings.length !== 13) throw new Error(`the city's stair up to Engine Row isn't there any more: ${landings.length} landings`);
  // one looks at the homes from their own landings, and from the rock before the stair's foot
  const eyes = city.pieces.filter((p) => p.g === home.g && p.kind === 'slab').map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  return dress(city, { climb: [...landings.map((p) => p.c), home.c], stairs: [home.c], only: [home.c], hidden: [], climbs: [NARROW, PUBLIC], eyes: [...eyes, [-204, 401.7, -167], [-192, 401.7, -162]], reach: 60, low: 398, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the last stair', dice: 2304 });
}
