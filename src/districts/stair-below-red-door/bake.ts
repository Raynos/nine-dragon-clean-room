// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the two public stairs under Red Door's terrace, one below the other, from 192 down to the gorge's floor at 64, and the homes beside them.
import type { P3 } from '../../look/towers/clothe';
import type { Box } from '../../zone/city/district';
import { bake as dress, type CityFile } from '../station-road/bake';

/** one home in each of the two, by which its group is found */
const UPPER = [144.395, 166.075, 25.349] as const, LOWER = [125.962, 93.575, 32.03] as const;
/** (the slabs of the terrace at 192 are Red Door's to draw) */
const CLIMBS: readonly Box[] = [{ min: { x: 129.5, y: 121.5, z: 12.5 }, max: { x: 153, y: 191.96, z: 35 } }, { min: { x: 114.5, y: 61.5, z: 23.5 }, max: { x: 139, y: 128, z: 47.5 } }];
export function bake(city: CityFile) {
  const at = [UPPER, LOWER].map(([nx, ny, nz]) => { const p = city.pieces.find(({ kind, c: [x, y, z] }) => kind === 'shell' && Math.hypot(x - nx, y - ny, z - nz) < .4); if (!p) throw new Error(`the city has no homes at ${nx}, ${ny}, ${nz} under Red Door any more`); return p; });
  // one looks at them from their own landings, and from the lane at their foot
  const eyes = city.pieces.filter((p) => at.some((q) => q.g === p.g) && p.kind === 'slab' && p.c[1] < 191).map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]), all = at.map((p) => p.c);
  // (the small house over the uppermost flight stands on Red Door's terrace, and is Red Door's too)
  const under = { ...city, pieces: city.pieces.filter((p) => p.c[1] < 192), rows: city.rows.filter((q) => q[1]! < 192) };
  return dress(under, { climb: all, stairs: all, only: all, hidden: [], climbs: CLIMBS, eyes: [...eyes, [127, 66, 47], [134, 66, 54]], reach: 60, low: 62, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the stairs under Red Door', dice: 1204 });
}
