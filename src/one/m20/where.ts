// Where mission 20 is in the city: on Engine Row's last street, twelve doors that face each other; on a stair that is put against the New Tower's west side for it, in free air, with its
// windows over the square; and on that tower's own top, which is level over eleven of its slices. Each place in metres of its own (where.ts of mission 3).
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { FRONTS, faceAt, frontAt, HOUSES, ROAD } from '../../districts/engine-row-last/where';
import { TOP as HIGHEST, TOWER } from '../../districts/new-tower/plan';
import type { Box } from '../../zone/city/district';
import { Doorway } from '../m3/where';
import { ROOF } from '../roof/roof';
import type { Lane } from './street';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** the street in the city's own x and z, y 0 its ground. He comes from the south, from the bench; the first pair of doors is the southernmost, and the screen hangs over the north end */
export const LAST = new Doorway(V(0, ROAD, 0));
export const LANE: Lane = { doors: [5, 4, 3, 2, 1, 0].map((i) => [V(faceAt(HOUSES[i]!.door), 0, HOUSES[i]!.door), V(frontAt(FRONTS[i]!.door), 0, FRONTS[i]!.door)] as const), end: V(-187.6, 0, -198.4) };
const first = LANE.doors[0]![0];
/** (he begins inside the street: across its south end, at z -166, stands the board wall of src/districts/last-stair/plan.ts. So far from it that the lens has room behind him: right before it, it turned round and showed him the boards) */
export const LAST_MARKS: Readonly<Record<string, Mark>> = { start: { at: V(-186.4, 0.03, -170.4), facing: PI }, door: { at: V(first.x + 1.3, 0.03, first.z), facing: -PI / 2 }, end: { at: V(-188, 0.03, -196.4), facing: PI } };

/** the stair: up from north to south, its windows (+x) look west */ export const STAIRS = new Doorway(V(69.2, 450, 117), PI);
/** m from the tower's middle to the roof's, and the slice it stands on: the highest */ const OUT = (TOWER.inner + TOWER.outer) / 2, SLICE = (21.5 * 2 * PI) / TOWER.slices;
/** the roof: -z out over the city to the north, the switch house at its east end. Lifted a hand's width off the tower's own */
export const TOP = new Doorway(V(TOWER.x + OUT * Math.cos(SLICE), HIGHEST + 0.12, TOWER.z + OUT * Math.sin(SLICE)), Math.atan2(-Math.cos(SLICE), -Math.sin(SLICE)));
const CORNERS = [-1, 1].flatMap((x) => [-1, 1].map((z) => TOP.to(x * ROOF.hx, 0, z * ROOF.hz))), XS = CORNERS.map((p) => p.x), ZS = CORNERS.map((p) => p.z), ROUND = 3.5;
/** what the plain city has standing up there (sheds, awnings, tanks: zone/city/roofs.ts) is out while he is on the roof. Only what lies wholly in it goes: so it reaches some metres over the edge */
export const CLEARED: Box = { min: V(Math.min(...XS) - ROUND, HIGHEST - 0.3, Math.min(...ZS) - ROUND), max: V(Math.max(...XS) + ROUND, HIGHEST + 16, Math.max(...ZS) + ROUND) };
/** the hole in the cliff where the steel door was: Mr Tse's small sun */ export const SUN: Vec = V(-169.6, 354, -167.5);
/** the middle of the four towers, a little under their tops */ export const TOWERS: Vec = V(147, 415, -190);
