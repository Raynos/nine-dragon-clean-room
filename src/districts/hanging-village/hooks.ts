// Irons in the Hanging Village: up the rows from the front, before the doors or on the planks between two houses; and under the front beams, down to the
// hanging walk and up from it again. Data only, the city's metres. A ring over an edge hangs out half a metre, and he lands a good step behind the rail.
import type { Hook } from '../../zone/hooks';
import { BELOW, BOARDS } from './below';
import { HOUSES, PLATES, floorOf } from './where';

const WEST = 270, OUT = .5;
/** over the front edge at that place along the row, before a house or between two */
function onto(row: number, z: number): Hook {
  const h = HOUSES.find((q) => q.row === row && Math.abs(z - q.z) < q.wide / 2), front = h ? h.x + 2.75 : PLATES.find((q) => q.row === row && z >= q.from && z <= q.to)!.front, floor = floorOf(row);
  return { id: `row${row + 1}-${Math.round(-z)}`, at: [front + OUT, floor + 1.35, z], turn: WEST, floor, in: OUT + .8 };
}
/** on a chain under the front beam, over the boards that hang there */
function under(z: number): Hook {
  const b = BOARDS.find((q) => z >= q.from && z <= q.to)!; return { id: `under-${Math.round(-z)}`, at: [b.front - .08, BELOW + 2, z], turn: WEST, floor: BELOW, in: b.deep / 2 - .08, hangs: true };
}
export const hooks: readonly Hook[] = [
  onto(0, -131), onto(0, -104), onto(0, -92.6), onto(1, -121.2), onto(1, -107), onto(1, -96.3), onto(2, -121), onto(2, -109.3), onto(2, -98.6),
  under(-115), under(-104), under(-97.4),
];
