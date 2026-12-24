// When the 6:10 lies under the gap in the footbridge, for whoever wants to drop on to it (aboard.ts): how long he may still jump, and how long he has to wait.
// The train comes out of the western rock, slows down before the bridge, and goes on into the eastern one; then it comes again.
import { M } from '../../metrics';
import { AHEAD, TRACK } from '../../rides/city-train';
import { CAR } from '../../rides/train';

/** m/s: past the bridge so slowly that he can choose a roof; from far off */
export const SLOW = 5, FAST = 16;
/** the middle of the train (x): whole in the rock at either end; so far on that it slows down for the bridge */
export const WEST = TRACK.from - AHEAD - 12, EAST = TRACK.to + AHEAD + 12, NEARS = 120 - AHEAD;
/** s from his button until he stands on a roof: two steps, and 3 m down. The tail has to be under him still */
export const FALLS = 2.6;
export const paceAt = (x: number): number => (x < NEARS ? FAST : SLOW);
/** the train, its middle at `x`, is under the point `at` of the line, and is still there when he comes down */
export const under = (x: number, at: number): boolean => x + AHEAD + CAR.hz - 0.7 > at && x - AHEAD - CAR.hz + 1 + FALLS * SLOW < at;
/** s until it is under it (again); 0: now */
export function comesIn(x: number, v: number, at: number): number {
  let t = 0; for (const dt = 0.1; t < 120 && !under(x, at); t += dt) { if (x > EAST) { x = WEST; v = 0; } const to = paceAt(x); v += Math.max(-M.railAccel * dt, Math.min(M.railAccel * dt, to - v)); x += v * dt; } return t;
}
