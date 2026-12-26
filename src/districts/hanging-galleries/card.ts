// D21, The New Tower: the Hanging Galleries, four storeys of planks before its north-east face, over the letter walk. (The ten lines are in ../new-tower/card.ts; a folder of its own, so that a
// phone holds only the part he is in.) What is true only here: everybody works for ten thousand people whom nobody has seen yet, and nobody looks in at a window for long.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { SILL } from '../new-tower/plan';
import { CRANE, FIRST, FLOORS, LAST, NEST, OUT, SLICES, UP, deck, half, on, type Deck } from './plan';

/** `turn` 0 looks out over the drop, 180 at the windows, 90 to the storey's beginning, -90 to its end */
const spot = (d: Deck, x: number, z: number, turn: number): Mark => { const [X, Y, Z] = on(d, x, z, .05); return { at: { x: X, y: Y, z: Z }, facing: (d.turn + turn) * Math.PI / 180 }; };
const round = (n: number, y0: number, y1: number, z1 = OUT + .1) => { const d = deck(0, n), h = half(z1), p = [[-h, 0], [h, 0], [-h, z1], [h, z1]].map(([x, z]) => on(d, x!, z!)), xs = p.map((q) => q[0]), zs = p.map((q) => q[2]); return { min: { x: Math.min(...xs), y: y0, z: Math.min(...zs) }, max: { x: Math.max(...xs), y: y1, z: Math.max(...zs) } }; };
const LOW = FLOORS[0] - 1.3, HIGH = NEST.y + 4, walk = SLICES.map((n) => round(n, LOW, FLOORS[3] + 5)), all = [...walk, ...[CRANE, NEST].map((d) => ({ min: { x: d.x - 3.2, y: d.y - 1, z: d.z - 3.2 }, max: { x: d.x + 3.2, y: d.y + 4, z: d.z + 3.2 } }))];
export const card: Card = {
  open: true, id: 'hanging-galleries', partOf: 'new-tower', number: 21, name: 'The New Tower', stops: { stop: 'The Hanging Galleries' },
  box: { min: { x: Math.min(...walk.map((b) => b.min.x)), y: LOW, z: Math.min(...walk.map((b) => b.min.z)) }, max: { x: Math.max(...walk.map((b) => b.max.x)), y: HIGH, z: Math.max(...walk.map((b) => b.max.z)) } }, walk: all,
  // what the city hangs on the tower's face where the galleries are now: it was only hidden, and would stand in his way unseen. (The tower's walls are longer than such a box, and stay)
  gone: SLICES.map((n) => { const [x, , z] = on(deck(0, n), 0, 1.7); return { min: { x: x - 6.3, y: UP + 4.5, z: z - 6.3 }, max: { x: x + 6.3, y: NEST.y + 4, z: z + 6.3 } }; }), covers: SLICES.map((n) => { const [x, , z] = on(deck(0, n), 0, 1.7); return { min: { x: x - 6.3, y: UP + 4.5, z: z - 6.3 }, max: { x: x + 6.3, y: SILL[1] + .6, z: z + 6.3 } }; }),
  ways: [], joins: [{ at: (([x, y, z]) => ({ x, y, z }))(on(deck(0, 26), 3.9, 3.35)), to: 'letter-walk' }],
  spots: {
    stop: spot(deck(0, 25), 3.4, 2.2, 90), rise: spot(deck(0, 25), 3.4, 2.2, 90), board: spot(deck(0, 25), -3.7, .75, 0),
    noodles: spot(deck(0, FIRST), .8, 2.15, 90), 'noodles-keeper': spot(deck(0, FIRST), 2.4, 2.15, -90), tea: spot(deck(0, LAST), -.8, 2.15, -90), 'tea-keeper': spot(deck(0, LAST), -2.4, 2.15, 90), smith: spot(deck(1, FIRST), .8, 2.15, 90), 'smith-keeper': spot(deck(1, FIRST), 2.4, 2.15, -90),
    camp: spot(deck(2, 26), 0, 2.8, 90), /* (a slice on from the men below: two gangs within 7 m of each other take turns) */ foreman: spot(deck(3, 27), -1, 3, -90), city: spot(deck(3, FIRST), 1.6, 4.4, 0), gorge: spot(NEST, -1.3, .75, 0),
    'find 1': spot(deck(2, 28), -4, .7, 0), 'find 2': spot(NEST, 1.2, -1, 0), 'find 3': spot(deck(3, LAST), -4, 1.6, 90), 'find 4': spot(deck(1, 27), -3.2, .7, 0),
  },
};
