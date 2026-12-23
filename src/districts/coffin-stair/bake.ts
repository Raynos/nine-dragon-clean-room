// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the public stair on the gorge's western side from the ledge at 180 past The Well's deck (215) up to Kitchen Line (250), and the homes beside it.
import type { P3 } from '../../look/towers/clothe';
import type { Box } from '../../zone/city/district';
import { bake as dress, type CityFile } from '../station-road/bake';

/** one piece of the stair, by which its group is found: the homes beside its flights */
const HOMES = [-132.44, 188.32, -37.17] as const;
const CLIMBS: readonly Box[] = [{ min: { x: -137, y: 178.2, z: -49 }, max: { x: -118.5, y: 251.6, z: -27.5 } }];
export function bake(city: CityFile) {
  const [nx, ny, nz] = HOMES, at = city.pieces.find(({ kind, c: [x, y, z] }) => kind === 'shell' && Math.hypot(x - nx, y - ny, z - nz) < .4); if (!at) throw new Error('the city has no homes at the stair to the coffin homes any more');
  // one looks at it from its own landings, from the ledge at its foot, from The Well's deck, and from Kitchen Line's railing
  const eyes = city.pieces.filter((p) => p.g === at.g && p.kind === 'slab').map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  return dress(city, { climb: [at.c], stairs: [at.c], only: [at.c], hidden: [], climbs: CLIMBS, eyes: [...eyes, [-117, 182, -39], [-141, 213, -25], [-139, 252, -44]], reach: 60, low: 178, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the stair to the coffin homes', dice: 2408 });
}
