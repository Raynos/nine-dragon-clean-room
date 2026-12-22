// The part of tools/zone/land.mjs that knows the city: its land, cut with the same code that would cut it in the game.
import places from '../../../pages/city/places.json';
import { landByCell } from '../../page/cells';
import { builtCity, type Packed } from '../../page/city-file';
import { packLand } from './land';

export function cutLand(file: Packed): { bytes: Uint8Array; cells: number; triangles: number } {
  const { land } = builtCity(file, places); if (!land) throw new Error('this city has no land'); const cells = landByCell(land);
  return { bytes: packLand(cells), cells: cells.size, triangles: [...cells.values()].reduce((n, c) => n + c.idx.length / 3, 0) };
}
