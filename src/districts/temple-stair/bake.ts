// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the public stair on the gorge's western side, from the river's bank at 64 past Temple Street (110) to 180, and the homes beside it.
import type { P3 } from '../../look/towers/clothe';
import type { Box } from '../../zone/city/district';
import { bake as dress, type CityFile } from '../station-road/bake';

/** one piece of each of its two shafts, by which their groups are found: the homes beside the flights */
const SHAFTS = [[-105.58, 118.32, -39.37], [-92, 71.24, -27.93]] as const;
const CLIMBS: readonly Box[] = [{ min: { x: -119, y: 106.5, z: -48 }, max: { x: -94, y: 183.6, z: -24.5 } }, { min: { x: -100, y: 62, z: -42.5 }, max: { x: -78.5, y: 113.5, z: -21.5 } }];
export function bake(city: CityFile) {
  const at = SHAFTS.map(([x, y, z]) => { const p = city.pieces.find(({ kind, c }) => kind === 'shell' && Math.hypot(x - c[0], y - c[1], z - c[2]) < .4); if (!p) throw new Error(`the city has no homes at ${x}, ${y}, ${z} any more`); return p; });
  // one looks at it from its own landings, from Coffin Row's bridge and yard, from Temple Street, and from the bank
  const own = new Set(at.map((p) => p.g)), eyes = city.pieces.filter((p) => own.has(p.g) && p.kind === 'slab').map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  return dress(city, { climb: at.map((p) => p.c), stairs: at.map((p) => p.c), only: at.map((p) => p.c), hidden: [], climbs: CLIMBS, eyes: [...eyes, [-103.5, 160, -52], [-117, 182, -41], [-98, 112, -22], [-76, 66, -42]], reach: 60, low: 62, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the western stair', dice: 2412 });
}
