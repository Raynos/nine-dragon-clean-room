// The porters' race: a pole with two full baskets on his shoulder, down the cliff road from one side to the other, round the last gate and back. Who runs it like
// a race loses half the fish on the way, and each costs him time.
import type { Gate } from '../../life/dash';
import type { RaceAt } from '../../life/race-posts';
import { road, spot } from './where';

/** the middle of a gate over the road */
const STANDS = 1.45, NEAR = 1.9;
const gate = (s: number, q: number, back = false): Gate => { const [x, y, z] = spot(s, q), r = road(s); return { at: { x, y: y + STANDS, z }, r: NEAR, yaw: Math.atan2(r.ax, r.az) + (back ? Math.PI : 0) }; };
/** [m along the road, m out from its middle], there and back. (The patrol comes up to s 61 and sees 7.5 m far: he turns before that) */
export const WAY = [[27.5, -2.6], [34.5, 0.6], /* (off the middle: with the pole on his shoulder he goes clear of the painted gate's posts) */ [41.8, 0.6], [49, -2.4], [52.8, 0], [48.5, 0.6], [41.8, 0], [34.5, -2.6], [27.5, 0.6], [20.5, -1]] as const;
const TURN = 4, START = spot(20.5, -1, 0.05), first = road(20.5);
export const PORTERS: RaceAt = {
  course: {
    id: 'west-market-porters', name: "Porters' race", start: { x: START[0], y: START[1], z: START[2] }, facing: Math.atan2(first.ax, first.az),
    gates: WAY.map(([s, q], i) => gate(s, q, i > TURN)), medals: { gold: 19, silver: 24, bronze: 34 },
  },
  stands: STANDS, posts: [], by: WAY.map(() => null), load: { each: 4, lost: 2, word: 'Fish' }, prize: 'step-boots',
};
