// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the public stair on the gorge's eastern side from Station Road (250) down to Red Door's terrace (192), and the homes beside it.
import type { P3 } from '../../look/towers/clothe';
import type { Box } from '../../zone/city/district';
import { bake as dress, type CityFile } from '../station-road/bake';

/** one piece of the stair, by which its group is found: the homes beside its flights */
const HOMES = [128.65, 239.91, -44.34] as const;
/** from the terrace it stands on to its head, and the low walls on that. No larger: beside it lie the great arch's footings and the slabs of Station Road, which stay the city's */
const CLIMBS: readonly Box[] = [{ min: { x: 119.6, y: 190.2, z: -54 }, max: { x: 140.6, y: 250.04, z: -30.5 } }, { min: { x: 119.6, y: 249.15, z: -50 }, max: { x: 137, y: 252.2, z: -30.5 } }];
export function bake(city: CityFile) {
  const [nx, ny, nz] = HOMES, at = city.pieces.find(({ kind, c: [x, y, z] }) => kind === 'shell' && Math.hypot(x - nx, y - ny, z - nz) < .4); if (!at) throw new Error('the city has no homes at the stair to Red Door any more');
  // one looks at it from its own landings, from the terrace at its foot, from Red Door's shutter, and from the railing of Station Road
  const eyes = city.pieces.filter((p) => p.g === at.g && p.kind === 'slab').map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  return dress(city, { climb: [at.c], stairs: [at.c], only: [at.c], hidden: [], climbs: CLIMBS, eyes: [...eyes, [134, 194, -24], [152, 194, -14], [133.8, 252, -50.8]], reach: 60, low: 190, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the stair to Red Door', dice: 2413 });
}
