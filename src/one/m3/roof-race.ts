// The race over the stair street: from the steps below the theatre up on to its roof by the hook, off its front edge and down the whole street under
// the umbrella, and back up over the houses, from side to side, to the roof he leapt from.
import type { DashData, Gate } from '../../life/dash';
import type { Post, RaceAt } from '../../life/race-posts';
import { TOPS } from './roofs';
import { groundAt } from './stair';

const gate = (x: number, y: number, z: number, r: number, yaw: number, flown?: true): Gate => ({ at: { x, y, z }, r, yaw, ...(flown && { flown }) }), DOWN = 0, UP = Math.PI;
/** a hoop that stands on a roof: its middle is this high */
export const STANDS = 1.45;
/** air that rises over the kitchens on the right of the lower flight, and holds him up for the last houses */
const AIR = { x: 0.4, z: 25, r: 4.4, y0: -4, y1: 11, lift: 6.5 } as const;
/** by which post he comes up to each of the hoops; null: he runs, jumps or flies there */
const BY = ['theatre', null, null, null, null, 'foot', 'e6', 'w5', 'e3', 'w2', 'w1', 'theatre'] as const;
export const COURSE: DashData = {
  id: 'stair-street-roofs', name: 'Roof race', start: { x: 0, y: groundAt(7.4) + 0.05, z: 7.4 }, facing: UP,
  gates: [
    gate(1.6, TOPS.theatre + STANDS, -2.3, 2, UP),
    gate(0, 10.6, 9, 3, DOWN, true), gate(-1, 9.1, 17, 3, DOWN, true), gate(0.8, 9, 28, 3.2, DOWN, true), gate(0, 7.9, 38, 3.2, DOWN, true),
    gate(1.4, TOPS.end + STANDS, 49.4, 2.4, DOWN),
    gate(6.8, TOPS.e6 + STANDS, 37.4, 2, UP), gate(-6, TOPS.w4 + STANDS, 22.8, 2.2, UP), gate(6.6, TOPS.e3 + STANDS, 15, 2.2, UP),
    gate(-6.6, TOPS.w2 + STANDS, 10.6, 2.2, UP), gate(-6.4, TOPS.w1 + STANDS, 7.2, 1.9, UP), gate(1.6, TOPS.theatre + STANDS, -2.3, 2.2, UP),
  ],
  medals: { gold: 26, silver: 38, bronze: 60 },
};

const post = (id: string, x: number, y: number, z: number, arm: Post['arm'], lx: number, lz: number): Post => ({ id, at: { x, y, z }, arm, land: { x: lx, y: y + 0.05, z: lz } });
const side = (id: 'w1' | 'w2' | 'w4' | 'w5' | 'e3' | 'e4' | 'e6', z: number): Post => { const s = id[0] === 'w' ? -1 : 1; return post(id, s * 4.95, TOPS[id], z, [-s * 0.75, 0], s * 6.3, z); };
export const RACE: RaceAt = {
  course: COURSE, stands: STANDS, by: BY, air: AIR, prize: 'roof-boots',
  posts: [
    post('theatre', 1.6, TOPS.theatre, -0.55, [0, 0.75], 1.6, -2.1), post('foot', 0.9, TOPS.end, 47.6, [0, -0.75], 1.4, 49),
    side('w1', 7.1), side('w2', 10.8), side('w4', 24.6), side('w5', 31.2), side('e3', 15), side('e4', 25.4), side('e6', 38.2),
  ],
  // (behind the two houses at the lower end)
  net: { x: [-6, 6], low: 2.13, high: TOPS.end + 6, z: 53 },
};
