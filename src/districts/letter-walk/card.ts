// D21, The New Tower: the letter walk, on the north side of its foot. (The ten lines are in ../new-tower/card.ts.) What is true only here:
//   people wave up at lit windows, and nobody ever waves back. Upstairs there is no telephone, so they write
//   next to    the bridge from the square, and round the south side Station Road: by the platforms before the two gates
// ../new-tower/foot.ts reads `open` here for the gap in the north railing and for the two bays that stand open.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { SILL } from '../new-tower/plan';
import { LAST, PAPER, ROOM, SLICES, TEA, TEA_AT, UP, WIDE, YARD, at, frame, on, side } from './plan';

const RAD = Math.PI / 180;
/** in slice n: `turn` 0 looks out over the drop, 180 up at the tower, -90 onwards, 90 back to the gate */
const spot = (n: number, x: number, z: number, turn: number): Mark => ({ at: at(n, x, z, .05), facing: (frame(n).turn + turn) * RAD });
/** round each slice of the terrace and its room: there he may be */
const walk = SLICES.map((n) => { const p = [[side(n, WIDE)[0], WIDE], [side(n, WIDE)[1], WIDE], [side(n, -5)[0], -5], [side(n, 0)[1], -5]].map(([x, z]) => on(n, x!, z!)), xs = p.map((q) => q[0]), zs = p.map((q) => q[2]); return { min: { x: Math.min(...xs), y: UP - 3, z: Math.min(...zs) }, /* (in the last two the bridge's own ground begins at x 166, z 130) */ max: { x: n === LAST ? 166 : Math.max(...xs), y: UP + 8, z: n === LAST - 1 ? 130 : Math.max(...zs) } }; });
const rim = (z: number): (readonly [number, number])[] => SLICES.flatMap((n) => [on(n, side(n, z)[1], z), on(n, side(n, z)[0], z)]).map(([x, , q]) => [x, q] as const);
export const card: Card = {
  id: 'letter-walk', partOf: 'new-tower', number: 21, name: 'The New Tower',
  box: { min: { x: Math.min(...walk.map((b) => b.min.x)), y: UP - 6, z: Math.min(...walk.map((b) => b.min.z)) }, max: { x: Math.max(...walk.map((b) => b.max.x)), y: UP + 12, z: Math.max(...walk.map((b) => b.max.z)) } },
  walk, /* (the city's signs and washing on the tower's face, as in ../new-tower/card.ts: that box doesn't reach round to the east) */ covers: SLICES.map((n) => { const [x, , z] = on(n, 0, 1.7); return { min: { x: x - 6.3, y: UP + 4.5, z: z - 6.3 }, max: { x: x + 6.3, y: SILL[1] + .6, z: z + 6.3 } }; }),
  floor: [...rim(WIDE + .2), ...rim(-5).reverse()], ways: [], joins: [{ at: { x: 72, y: UP, z: 138.5 }, to: 'new-tower' }, { at: { x: 69.6, y: UP, z: 134.2 }, to: 'tower-stair' }, { at: { x: 168, y: UP, z: 137 }, to: 'station-road-bridge' }, /* (the scaffold stair) */ { at: at(26, 4.6, 4.65, .05), to: 'hanging-galleries' }], open: true, stops: { stop: 'The letter walk' },
  spots: {
    rise: spot(17, 1, 3, -90), stop: spot(17, -2.2, 3.3, -90), view: spot(21, -.6, 5.2, 0), yard: spot(YARD, 1, 3, 90), east: spot(LAST - 1, 0, 3, 90),
    trader: spot(PAPER, .4, TEA_AT + .75, 180), 'trader-keeper': spot(PAPER, .4, TEA_AT - .95, 0),
    tea: spot(TEA, .4, TEA_AT + .75, 180), 'tea-keeper': spot(TEA, .4, TEA_AT - .95, 0), letters: spot(ROOM, -.35, -1.25, 180), 'letters-keeper': spot(ROOM, -.35, -3.1, 0),
  },
};
