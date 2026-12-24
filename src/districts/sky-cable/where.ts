// W20, the sky cable: an open cabin on a cable, from the wind engines down over the whole city to the tea terraces, 440 m through free air. Measured on the city: on this line nothing stands in its way,
// also where the cable hangs through. City metres. A cabin's own frame: +z is the way to the terraces, +x its left, 0 the middle of its floor.
import type { Vec } from '../../core/hook';
import { ROAD } from '../engine-row/where';
import { on, type Deck } from '../mill-roofs/plan';
import { FLOOR, side } from '../tea-terraces/plan';
import { LIP_GAP, RIM_GAP } from './gap';

export const LOW = FLOOR[4], HIGH = ROAD;
/** half its width and length, the roof, the rail one looks over, half a gate, how high over the floor the cable runs, and the boards from a landing's edge to it */
export const CABIN = { hx: 1.7, hz: 2.6, high: 3.1, rail: 1, gate: .8, cable: 4.05, sill: 1.35 } as const;
/** m/s: over the edge, over the middle of the city, and empty */
export const PACE = { quick: 7.5, slow: 3.4, empty: 20 } as const;
/** m that the cable hangs through in its middle, and into how many straight pieces its line is cut */
export const SAG = 13, PIECES = 16;
const [qx, , qz] = on(side(RIM_GAP.side), 0, .15), P = { x: LIP_GAP.x, z: LIP_GAP.z }, dx = qx - P.x, dz = qz - P.z, long = Math.hypot(dx, dz), ux = dx / long, uz = dz / long;
/** the way to the terraces: radians, and degrees */
export const YAW = Math.atan2(dx, dz), TURN = YAW * 180 / Math.PI;
const deck = (x: number, z: number, y: number): Deck => ({ x, z, y, turn: TURN, hx: 0, hz: 0 });
/** the edges of both landings: z runs out to the cabin at Engine Row, and in from it at the terraces */
export const ROW: Deck = deck(P.x, P.z, HIGH), TEA: Deck = deck(qx, qz, LOW);
const OUT = CABIN.sill + CABIN.hz + .04;
/** the middle of its floor at its two stops */
export const TOP: Vec = { x: P.x + ux * OUT, y: HIGH, z: P.z + uz * OUT }, END: Vec = { x: qx - ux * OUT, y: LOW, z: qz - uz * OUT };
/** its line, from stop to stop */
export const LINE: readonly Vec[] = Array.from({ length: PIECES + 1 }, (_, i) => { const k = i / PIECES; return { x: TOP.x + (END.x - TOP.x) * k, y: TOP.y + (END.y - TOP.y) * k - SAG * 4 * k * (1 - k), z: TOP.z + (END.z - TOP.z) * k }; });
/** the gates of the landings, at the edge: they stand in his way as long as no cabin is there */
export const GATES = [on(ROW, 0, .06), on(TEA, 0, -.06)] as const;
