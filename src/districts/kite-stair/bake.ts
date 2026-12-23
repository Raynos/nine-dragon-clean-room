// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the public stair up the cliff from the Four Towers' forecourt at 330 to the Kite Roofs' street at 395, and the homes beside it.
import type { P3 } from '../../look/towers/clothe';
import type { Box } from '../../zone/city/district';
import { bake as dress, type CityFile } from '../station-road/bake';

/** one home of it, by which its group is found */
const HOME = [164.75, 337.7, -109.56] as const;
/** (what lies turned is measured as if it did not: hence so wide) */
const CLIMBS: readonly Box[] = [{ min: { x: 154.2, y: 328.2, z: -113.9 }, max: { x: 175.5, y: 396.7, z: -96.4 } }];
export function bake(city: CityFile) {
  const home = city.pieces.find(({ kind, c: [x, y, z] }) => kind === 'shell' && Math.hypot(x - HOME[0], y - HOME[1], z - HOME[2]) < .4); if (!home) throw new Error('the city has no homes on the cliff stair under Kite Roofs any more');
  // one looks at them from their own landings, and from the forecourt's gate
  const eyes = city.pieces.filter((p) => p.g === home.g && p.kind === 'slab').map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  return dress(city, { climb: [home.c], stairs: [home.c], only: [home.c], hidden: [], climbs: CLIMBS, eyes: [...eyes, [152, 331.7, -105]], reach: 60, low: 328, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the kite stair', dice: 1805 });
}
