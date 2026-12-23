// The light well south of the hall, under the opening in Dragon Gate Square: homes on its three far sides, from 15 m under this floor up to 6 m over it,
// where the square's own homes begin (opening.ts, HOMES). The city's plain side halls stand behind them. Seen from the hall's rail and from the square, straight down. In the hall's metres.
import type { Block } from '../look/kit/block';
import { WELL } from '../look/market/hall';
import type { Paint } from '../look/parts/shape';
import { homes } from './stair-house';

/** its sides, .3 m before the edges of the city's floors; in the north they begin behind the ends of the hall's own walls */
const WEST = -5.2, EAST = 14.2, NORTH = 14.4, SOUTH = 34.7, HIGH = 21.2;
const RED: Paint = { scan: 'plaster-pink', tint: [1.05, 0.18, 0.11], wet: 0.9, grime: 0.5 }, STONE: Paint = { scan: 'concrete-stained', tint: [0.95, 0.8, 0.64], wet: 0.7, grime: 0.8 };
export function lightWell(b: Block): void {
  const low = WELL.low, long = SOUTH - NORTH, mid = (SOUTH + NORTH) / 2, was = b.distant; b.distant = true;
  homes(b, [WEST, low, mid], 90, long, 811, HIGH, false); homes(b, [EAST, low, mid], -90, long, 829, HIGH, false); homes(b, [(WEST + EAST) / 2, low, SOUTH], 180, EAST - WEST, 853, HIGH, false);
  // the square's red corner columns end 4.6 m over this floor: here they go on down past the rail, before the plain posts of the city
  for (const x of [-5.55, 14.55]) { b.walls.box([x - 0.73, -1.2, 14.22], [x + 0.73, 4.64, 15.68], RED, { bevel: 0.05 }); b.walls.box([x - 0.78, 0, 14.17], [x + 0.78, 0.5, 15.73], STONE, { bevel: 0.04 }); }
  // cloth and lanterns from side to side, under the galleries: none hangs in the middle, where one looks down
  for (const [y, z] of [[-5.5, 19], [1.8, 31.5], [5.2, 21]] as const) b.draw('line', [WEST + 0.2, y, z], 0, { seed: 91 + z, to: [EAST - WEST - 0.4, 0.3, 0.8] });
  for (const [y, z] of [[4.6, 18], [5.5, 29], [-2.6, 28]] as const) b.draw('lanterns', [WEST + 0.2, y, z], 0, { seed: 97 + z, to: [EAST - WEST - 0.4, 0.2, -0.7], open: true });
  // light from the doors below, up the walls
  for (const [x, y, z, power] of [[WEST + 1.4, -9, 22, 80], [EAST - 1.4, -9, 28, 80], [4.5, -6, SOUTH - 1.6, 95], [WEST + 1.5, 2.6, 27.5, 80], [EAST - 1.5, 2.6, 21, 80], [1.5, 2.2, SOUTH - 1.6, 95]] as const) b.walls.lamp({ at: [x, y, z], colour: [1, 0.64, 0.32], power, reach: 9, kind: 'room' });
  b.distant = was;
}
