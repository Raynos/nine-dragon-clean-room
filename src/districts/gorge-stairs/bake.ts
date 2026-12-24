// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the public stair up the gorge's west wall from the coffin makers' street at 206 to the north road at 250, and the homes beside it.
import type { P3 } from '../../look/towers/clothe';
import type { Box } from '../../zone/city/district';
import { bake as dress, type CityFile } from '../station-road/bake';

/** (what lies turned is measured as if it did not: hence so wide) */
const CLIMBS: readonly Box[] = [{ min: { x: -97, y: 197, z: -194.5 }, max: { x: -77, y: 253, z: -177 } }];
export function bake(city: CityFile) {
  const [{ min, max }] = CLIMBS as [Box], home = city.pieces.find(({ kind, c: [x, y, z] }) => kind === 'shell' && x > min.x && x < max.x && y > 206 && y < 250 && z > min.z && z < max.z); if (!home) throw new Error('the city has no homes on the public stair over the coffin makers any more');
  // one looks at them from their own landings, and from the street below
  const eyes = city.pieces.filter((p) => p.g === home.g && p.kind === 'slab' && p.c[1] > 200).map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  return dress(city, { climb: [home.c], stairs: [home.c], only: [home.c], hidden: [], climbs: CLIMBS, eyes: [...eyes, [-82, 208.3, -172]], reach: 60, low: 197, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the gorge stairs', dice: 808 });
}
