// Only for tools/zone/station-road.mjs, as ../east-stairs/bake.ts is: the public stair in the south-west, from the porters' road (250) down to Rope Street (180), and the homes on it.
import type { P3 } from '../../look/towers/clothe';
import { bake as dress, type CityFile } from '../station-road/bake';

/** one home of it, by which its group is found */
const HOME = [-207.85, 188.32, 182.03] as const;
export function bake(city: CityFile) {
  const [hx, hy, hz] = HOME, home = city.pieces.find(({ kind, c: [x, y, z] }) => kind === 'shell' && Math.hypot(x - hx, y - hy, z - hz) < .1); if (!home) throw new Error('the city has no homes on the stair under the porters\' road any more');
  // one looks at them from their own terraces, from the street and from over the gorge
  const eyes = city.pieces.filter((p) => p.g === home.g && p.kind === 'slab' && p.c[1] > 179).map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  // (the house on the highest terrace, right behind the porters' gate, is gone: card.ts)
  const kept = { ...city, pieces: city.pieces.filter(({ g, kind, c: [x, y, z] }) => !(g === home.g && kind === 'shell' && y > 251 && x < -206 && z < 186)) };
  return dress(kept, { climb: [home.c], stairs: [home.c], only: [home.c], hidden: [], climbs: [{ min: { x: -219, y: 176, z: 175 }, max: { x: -192.4, y: 249.7, z: 195 } }, { min: { x: -211.5, y: 176, z: 175 }, max: { x: -192.4, y: 252.4, z: 195 } }], eyes: [...eyes, [-202, 182, 212]], reach: 60, low: 180.6, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'rope street', dice: 1822 });
}
