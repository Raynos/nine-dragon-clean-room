// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the public stair up the cliff from Kitchen Line's northern end at 250 to the street at 325 under the Hanging Village, and the homes beside it.
import type { P3 } from '../../look/towers/clothe';
import type { Box } from '../../zone/city/district';
import { bake as dress, type CityFile } from '../station-road/bake';

/** one home of it, by which its group is found */
const HOME = [-170.249, 258.95, -48.31] as const;
/** (what lies turned is measured as if it did not: hence so wide) */
const CLIMBS: readonly Box[] = [{ min: { x: -181.5, y: 249.4, z: -64 }, max: { x: -157, y: 327, z: -40 } }];
export function bake(city: CityFile) {
  const home = city.pieces.find(({ kind, c: [x, y, z] }) => kind === 'shell' && Math.hypot(x - HOME[0], y - HOME[1], z - HOME[2]) < .4); if (!home) throw new Error('the city has no homes on the public stair over Kitchen Line any more');
  // one looks at them from their own landings, and from Kitchen Line's northern end
  const eyes = city.pieces.filter((p) => p.g === home.g && p.kind === 'slab').map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  return dress(city, { climb: [home.c], stairs: [home.c], only: [home.c], hidden: [], climbs: CLIMBS, eyes: [...eyes, [-153, 251.8, -46]], reach: 60, low: 249, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the cliff stair', dice: 1602 });
}
