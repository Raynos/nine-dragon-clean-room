// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the public stair up the east wall from Sparrow Town's street (103) to the ring road (250), and the homes beside it.
// Its storeys under that street are the Drowned Market's (../drowned-market/climb.ts).
import type { P3 } from '../../look/towers/clothe';
import type { Box } from '../../zone/city/district';
import { bake as dress, type CityFile } from '../station-road/bake';

/** one home of it, by which its group is found */
const HOME = [194.835, 100.75, 184.784] as const;
/** from its first landing over Sparrow Town (110.4), up to which the market draws it, to over the railings of the ring road */
const CLIMB: Box = { min: { x: 184.5, y: 110.7, z: 166.5 }, max: { x: 218, y: 252.4, z: 187.5 } };
export function bake(city: CityFile) {
  const [hx, hy, hz] = HOME, home = city.pieces.find(({ kind, c: [x, y, z] }) => kind === 'shell' && Math.hypot(x - hx, y - hy, z - hz) < .1); if (!home) throw new Error('the city has no homes on the public stair over Sparrow Town any more');
  // one looks at them from their own landings, from Sparrow Town and from the ring road
  const eyes = city.pieces.filter((p) => p.g === home.g && p.kind === 'slab' && p.c[1] > 103).map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  return dress(city, { climb: [home.c], stairs: [home.c], only: [home.c], hidden: [], climbs: [CLIMB], eyes: [...eyes, [190, 105, 190], [214, 252, 160]], reach: 60, low: 111.6, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the east stairs', dice: 1703 });
}
