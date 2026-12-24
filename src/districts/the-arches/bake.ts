// Only for tools/zone/station-road.mjs, as ../rope-street/bake.ts is: the same public stair further down, from Rope Street (180) to the roof over the arches (110), and the homes on it.
import type { P3 } from '../../look/towers/clothe';
import { bake as dress, type CityFile } from '../station-road/bake';

/** one home of it, by which its group is found */
const HOME = [-200.873, 112, 193.906] as const;
export function bake(city: CityFile) {
  const [hx, hy, hz] = HOME, home = city.pieces.find(({ kind, c: [x, y, z] }) => kind === 'shell' && Math.hypot(x - hx, y - hy, z - hz) < .1); if (!home) throw new Error('the city has no homes on the stair under the porters\' road any more');
  const eyes = city.pieces.filter((p) => p.g === home.g && p.kind === 'slab' && p.c[1] > 109 && p.c[1] < 179).map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  // (what begins over Rope Street's paving is dressed there)
  const kept = { ...city, pieces: city.pieces.filter((p) => !(p.g === home.g && p.kind === 'shell' && p.c[1] + p.size[1] / 2 > 180.6)) };
  return dress(kept, { climb: [home.c], stairs: [home.c], only: [home.c], hidden: [], climbs: [{ min: { x: -219, y: 107, z: 175 }, max: { x: -186, y: 177.4, z: 195 } }], eyes: [...eyes, [-195, 112, 208]], reach: 60, low: 110.6, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the arches', dice: 1110 });
}
