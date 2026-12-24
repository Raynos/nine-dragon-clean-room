// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the public stair up the gorge's west wall from the north road at 250 to the gold street at 325, and the homes beside it.
import type { P3 } from '../../look/towers/clothe';
import type { Box } from '../../zone/city/district';
import { bake as dress, type CityFile } from '../station-road/bake';

/** (what lies turned is measured as if it did not: hence so wide) */
const CLIMBS: readonly Box[] = [{ min: { x: -134.5, y: 249.4, z: -194.5 }, max: { x: -116, y: 327.5, z: -174 } }];
export function bake(city: CityFile) {
  const [{ min, max }] = CLIMBS as [Box], home = city.pieces.find(({ kind, c: [x, y, z] }) => kind === 'shell' && x > min.x && x < max.x && y > 252 && y < 322 && z > min.z && z < max.z); if (!home) throw new Error('the city has no homes on the public stair to the gold street any more');
  // one looks at them from their own landings, and from the rock before the stair
  const eyes = city.pieces.filter((p) => p.g === home.g && p.kind === 'slab').map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  return dress(city, { climb: [home.c], stairs: [home.c], only: [home.c], hidden: [], climbs: CLIMBS, eyes: [...eyes, [-112, 251.8, -183]], reach: 60, low: 249, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the gold street stair', dice: 1617 });
}
