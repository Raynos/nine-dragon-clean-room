// Irons at Red Door that the rule for the whole city does not find, or not well: one after the other the canopy over the theatre's door and the small
// house at the north end, from whose roof he drops on those who take the toll; and two on chains, by which he swings through the passage to the lane.
// `s` and `q` as in look/street/where.ts. What hangs on the theatre goes with it.
import { ALONG, spot } from '../../look/street/where';
import type { Hook } from '../../zone/hooks';
import { card } from './card';
import { BEAMS, CHAIN } from './roofs';

const DEG = 180 / Math.PI, OUT = Math.atan2(ALONG.out[0], ALONG.out[1]) * DEG, NORTH = Math.atan2(-ALONG.u[0], -ALONG.u[1]) * DEG, OVER = 1.35, until = card.after!.mission;
/** heights over the paving: the canopy over the door, the flat roof of the small house before the stair tower */
const CANOPY = 5.07, SMALL = 5.9, MIDDLE = (BEAMS.from + BEAMS.to) / 2;
const edge = (id: string, s: number, q: number, up: number, turn: number, into: number): Hook => ({ id, at: spot(s, q, up + OVER), turn, floor: ALONG.foot + up, in: into });
const swing = (id: string, q: number, turn: number): Hook => ({ id, at: spot(MIDDLE, q, BEAMS.low - CHAIN), turn, floor: ALONG.foot, in: 3.2, hangs: CHAIN, until });
export const hooks: readonly Hook[] = [
  { ...edge('canopy', 18.2, 2.7, CANOPY, OUT + 180, 1.35), until }, edge('small-house', -15, 2.6, SMALL, NORTH, 1.5),
  swing('to-the-lane', BEAMS.q[0], OUT + 180), swing('from-the-lane', BEAMS.q[1], OUT),
];
