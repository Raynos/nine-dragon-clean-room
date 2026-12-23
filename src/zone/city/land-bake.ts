// The part of tools/zone/land.mjs that knows the city: its land, cut with the same code that would cut it in the game.
import places from '../../../pages/city/places.json';
import { landByCell } from '../../page/cells';
import { builtCity, type Packed } from '../../page/city-file';
import { EVERY } from './district';
import { packLand } from './land';
import { undress } from './undress';

/** Its pieces that lie in the plane of the ground (src/page/pieces.ts, `level`): in the city as it is, and with the rooms that the districts have cut into the rock */
export function raised(file: Packed): string[] {
  const all = new Set(builtCity(file, places).raised); undress(file, EVERY); for (const id of builtCity(file, places).raised) all.add(id); return [...all].sort((a, b) => Number(a) - Number(b) || (a < b ? -1 : 1));
}
/** with the rooms that the districts have cut into the rock */
export function cutLand(file: Packed): { bytes: Uint8Array; cells: number; triangles: number } {
  undress(file, EVERY); const { land } = builtCity(file, places); if (!land) throw new Error('this city has no land'); const cells = landByCell(land);
  return { bytes: packLand(cells), cells: cells.size, triangles: [...cells.values()].reduce((n, c) => n + c.idx.length / 3, 0) };
}
