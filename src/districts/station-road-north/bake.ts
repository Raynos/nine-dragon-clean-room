// Only for tools/zone/station-road.mjs, as ../station-road/bake.ts is: the open stair from this street up to Tower Road, 80 m, and the homes on it.
import type { P3 } from '../../look/towers/clothe';
import type { Box } from '../../zone/city/district';
import { bake as dress, NORTH, type CityFile } from '../station-road/bake';

const CLIMB: Box = { min: { x: 108.9, y: 248.2, z: -116.2 }, max: { x: 129.6, y: 331.7, z: -98.2 } };
export function bake(city: CityFile) {
  // one looks at it from its own landings all the way up, and from the yard before it
  const [nx, ny, nz] = NORTH, group = city.pieces.find(({ c: [x, y, z] }) => Math.hypot(x - nx, y - ny, z - nz) < .15)?.g, eyes = city.pieces.filter((p) => p.g === group && p.kind === 'slab' && p.c[1] > 249).map(({ c: [x, y, z] }): P3 => [x, y + 1.9, z]);
  const baked = dress(city, { climb: [NORTH], stairs: [NORTH], only: [NORTH], hidden: [], climbs: [CLIMB], eyes: [...eyes, [106, 252, -92]], reach: 80, fronts: [{ left: [0, 0], right: [1, 0] }], seed: 'the north stair', dice: 2404 });
  // the covered stair outside on the row of houses: its treads and its roofs, which the city draws bare (x, y, z, long, high, wide, turn, 1 for a roof)
  const hung = city.rows.filter(([x, y, z, , high, wide]) => x! > 105 && x! < 147 && y! > 249 && y! < 331 && z! > -100 && z! < -68 && ((high === .65 && wide === 2.5) || (high === .2 && wide === 3.1))).map((q) => [...q.slice(0, 7).map((v) => Math.round(v * 100) / 100), q[4] === .2 ? 1 : 0]);
  return { ...baked, stair: { ...baked.stair, hung } };
}
