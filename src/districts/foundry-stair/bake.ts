// Only for tools/zone/station-road.mjs, as ../the-arches/bake.ts is: the same public stair, its last piece, from the roof over the arches (110) to the valley's ground (64), and the homes on it.
import type { P3 } from '../../look/towers/clothe';
import { bake as dress, type CityFile } from '../station-road/bake';

/** one home of it, by which its group is found */
const HOME = [-200.677, 105.517, 193.923] as const;
export function bake(city: CityFile) {
  const [hx, hy, hz] = HOME, home = city.pieces.find(({ kind, c: [x, y, z] }) => kind === 'shell' && Math.hypot(x - hx, y - hy, z - hz) < .1); if (!home) throw new Error('the city has no homes on the stair under the arches any more');
  const eyes = city.pieces.filter((p) => p.g === home.g && p.kind === 'slab' && p.c[1] > 63 && p.c[1] < 106).map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  // (what stands on the arches' roof is dressed there)
  const kept = { ...city, pieces: city.pieces.filter((p) => !(p.g === home.g && p.kind === 'shell' && p.c[1] + p.size[1] / 2 > 110.2)) };
  return dress(kept, { climb: [home.c], stairs: [home.c], only: [home.c], hidden: [], climbs: [{ min: { x: -219, y: 62, z: 175 }, max: { x: -186, y: 106.9, z: 195 } }], eyes: [...eyes, [-184, 66, 200]], reach: 60, low: 64.6, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the foundry stair', dice: 6411 });
}
