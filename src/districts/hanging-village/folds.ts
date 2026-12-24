// The village's two folded stairs, point by point, for the arrow (src/zone/folds.ts): over the felt floors it took the flight over him or under him for his own, and changed its mind at every turn. On each
// landing he stands before the foot of one flight and then before the next one's. As numbers, for the arrow is there before the district; tests/zone/folds.test.ts holds them to the stairs as they are built.
import type { Vec } from '../../core/hook';
import { BRIDGE } from '../last-stair/where';
import { FLIGHTS, TURNS } from './where';

/** m from a flight's end that he stands on the landing before it */ const STANDS = 0.5;
/** flight after flight: its x, its foot's height, and between which two z it goes to and fro */
const up = (flights: readonly { x: number; y: number }[], rise: number, from: number, to: number): Vec[] => { const out = Math.sign(from - to) * STANDS; return flights.flatMap(({ x, y }, k) => { const [a, b] = k % 2 ? [to - out, from + out] : [from + out, to - out]; return [{ x, y, z: a }, { x, y: y + rise, z: b }]; }); };
/** the second street's, as the city has it (STAIR of ./second.ts) */
const SECOND = [-174.06, -175.31, -174.06, -175.63, -174.38, -176.01, -174.76, -176.38, -175.13].map((x, i) => ({ x, y: 324.92 + 3.125 * i }));
/** the three that go on from it to the topmost gallery (UPPER of ./upper.ts) */
const UPPER = [-173.2, -174.4, -173.2].map((x, i) => ({ x, y: 353.12 + 3.127 * i }));
/** and the narrow one from there up to Engine Row (RUNS of ../last-stair/plan.ts) */
const NARROW = [-176.7, -177.95, -176.7, -178.27, -177.02, -178.65, -177.4, -179.02, -177.77, -179.4, -178.15, -179.77].map((x, i) => ({ x, y: 362.53 + 3.128 * i }));
export const FOLDS: readonly (readonly Vec[])[] = [
  up(FLIGHTS, TURNS.rise, TURNS.south, TURNS.north),
  [...up(SECOND, 3.11, -156.65, -161.48), ...up(UPPER, 3.127, -161.48, -156.65), { x: BRIDGE.from[0], y: BRIDGE.y, z: BRIDGE.from[1] + STANDS }, { x: BRIDGE.to[0], y: BRIDGE.y, z: BRIDGE.to[1] - STANDS }, ...up(NARROW, 3.12, -165.42, -170.25)],
];
