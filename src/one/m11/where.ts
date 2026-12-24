// Where the eleventh mission plays in the city. Behind the Foundry's gate a black road runs on under the riverside to the pump pit; under its hatch lie the drains, and at their foot
// an iron door leads up a dry stair into the hall of the First Station. Both are closed places in free air, where nobody sees them from outside.
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { card as foundry } from '../../districts/foundry/card';
import { card as wheels } from '../../districts/first-station-wheels/card';
import { BOTTOM, TOP } from '../../drains/ground';
import { Doorway } from '../m3/where';
import { V } from './river';

const PI = Math.PI, EAST = PI / 2, mark = (x: number, y: number, z: number, facing = PI): Mark => ({ at: V(x, y + 0.05, z), facing }); type Marks = Readonly<Record<string, Mark>>;
/** before the gate in the Foundry's hall: there he goes in under it, and there he is again when he leaves */ export const GATE: Mark = foundry.spots.gate!;
/** the road, in its own metres: he comes from +z, and the pit is at -z */ export const ROAD = new Doorway(V(-56, 96, 72), PI);
export const ROAD_MARKS: Marks = { start: mark(0, 0, 22.4), queue: mark(-3.6, 0, 7.6), rim: mark(1.2, 0, -14.5), hatch: mark(0, -3, -20.2) };
/** the drains, in theirs (src/drains/ground.ts) */ export const DRAINS = new Doorway(V(-104, -28, -104), -EAST);
export const DRAINS_MARKS: Marks = { start: mark(0, TOP, -9, 0), head: mark(36.6, TOP, 50.5, EAST), foot: mark(54.5, BOTTOM, 50.5, -EAST), stair: mark(65.6, BOTTOM, 50.5, EAST) };
/** where the stair comes out, and the next mission begins */ export const KNOCK: Mark = wheels.spots.knock!;
/** the tunnel's far end: he may leave by it */ export const BACK: Vec = V(0, 1.1, 26.4);
