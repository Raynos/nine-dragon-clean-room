// D21, The New Tower: the letter walk, on the north side of its foot. (The ten lines are in ../new-tower/card.ts.) What is true only here:
//   people wave up at lit windows, and nobody ever waves back. Upstairs there is no telephone, so they write
//   next to    the bridge from the square, and round the south side Station Road: both by the platform before the shut gate
// ../new-tower/foot.ts reads `open` here for the gap in the north railing and for the two bays that stand open.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { LAST, ROOM, SLICES, START, TEA, TEA_AT, UP, WIDE, FIRST, at, frame, half, on } from './plan';

const RAD = Math.PI / 180;
/** in slice n: `turn` 0 looks out over the drop, 180 up at the tower, -90 onwards, 90 back to the gate */
const spot = (n: number, x: number, z: number, turn: number): Mark => ({ at: at(n, x, z, .05), facing: (frame(n).turn + turn) * RAD });
const right = (n: number, z: number): number => (n === FIRST ? START : half(z));
/** round each slice of the terrace and its room: there he may be */
const walk = SLICES.map((n) => { const p = [[-half(WIDE), WIDE], [right(n, WIDE), WIDE], [-half(-5), -5], [right(n, 0), -5]].map(([x, z]) => on(n, x!, z!)), xs = p.map((q) => q[0]), zs = p.map((q) => q[2]); return { min: { x: Math.min(...xs), y: UP - 3, z: Math.min(...zs) }, max: { x: Math.max(...xs), y: UP + 8, z: Math.max(...zs) } }; });
const rim = (z: number): (readonly [number, number])[] => SLICES.flatMap((n) => [on(n, right(n, z), z), on(n, -half(z), z)]).map(([x, , q]) => [x, q] as const);
export const card: Card = {
  id: 'letter-walk', partOf: 'new-tower', number: 21, name: 'The New Tower',
  box: { min: { x: Math.min(...walk.map((b) => b.min.x)), y: UP - 6, z: Math.min(...walk.map((b) => b.min.z)) }, max: { x: Math.max(...walk.map((b) => b.max.x)), y: UP + 12, z: Math.max(...walk.map((b) => b.max.z)) } },
  walk, floor: [...rim(WIDE + .2), ...rim(-5).reverse()], ways: [], stops: { stop: 'The letter walk' },
  spots: {
    rise: spot(17, 1, 3, -90), stop: spot(17, -2.2, 3.3, -90), view: spot(21, -.6, 5.2, 0), yard: spot(LAST, 1, 3, 90),
    tea: spot(TEA, .4, TEA_AT + .75, 180), 'tea-keeper': spot(TEA, .4, TEA_AT - .95, 0), letters: spot(ROOM, -.35, -1.25, 180), 'letters-keeper': spot(ROOM, -.35, -3.1, 0),
  },
};
