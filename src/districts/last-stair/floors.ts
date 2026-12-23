// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs): the bridge, the fence and the railings.
import type { Solid } from '../../core/place';
import { laneAt } from '../../ground/feel';
import { RUNS, solids } from './plan';

export const floors = (): Solid[] => solids().filter((b) => !b.edge);
/** the narrow stair's flights that lie between two lines of the grid */
export const lanes = RUNS.flatMap(([ax, ay, az, bx, by, bz]) => laneAt((ax + bx) / 2, az, bz, ay, by));
