// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the low houses round the lane and the yard at the foot of the iron stair, and those one looks down on from it.
import type { P3 } from '../../look/towers/clothe';
import { bake as dress, type CityFile } from '../station-road/bake';
import { BRIDGE, GROUND, LANDINGS } from './where';

/** the ground they stand on, and how far from the lane they are dressed (m) */
const AREA = { x0: -168, x1: -128, z0: 195, z1: 248 } as const;
export function bake(city: CityFile) {
  const homes = city.pieces.filter(({ kind, c: [x, y, z], size }) => kind === 'shell' && y - size[1] / 2 > GROUND - .5 && y - size[1] / 2 < GROUND + .5 && x > AREA.x0 && x < AREA.x1 && z > AREA.z0 && z < AREA.z1).map((p) => p.c); if (homes.length < 7) throw new Error(`the city has only ${homes.length} low houses under the freight yard`);
  const eyes: P3[] = [[-138, 65.7, 234], [-146, 65.7, 233.3], [-154, 65.7, 233], [-160, 65.7, 228], ...LANDINGS.map(({ x1, z0, z1, y }): P3 => [x1, y + 1.7, (z0 + z1) / 2]), [BRIDGE.x0, BRIDGE.y + 1.7, 231]];
  return dress(city, { climb: [], stairs: [], only: homes, hidden: [], climbs: [], eyes, reach: 60, low: GROUND, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the low houses', dice: 1164 });
}
