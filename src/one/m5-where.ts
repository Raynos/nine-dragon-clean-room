// Where the fifth mission plays in the city, each place in metres of its own: the table on the roof beside the theatre, the switch hall behind Hum Street's south door, a hole in the
// cliff over that street, the red door's step, and the low wall of the roof homes, right before the New Tower.
import type { Mark } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { spot } from '../districts/hum-street/where';
import { ROOF_SPOTS } from '../districts/red-door/roof-homes';
import { Doorway } from './m3/where';
import { TABLE } from './m4/where';
import { HALL } from './m5-wu';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, y: number, z: number, facing = PI): Mark => ({ at: V(x, y, z), facing }), at = (d: Doorway, x: number, y: number, z: number, out = d.out): Doorway => new Doorway(d.to(x, y, z), out);
/** all who are named so, a hand's width over the floor, for whoever is put there */ type Marks = Readonly<Record<string, Mark>>;

// ---------------------------------------------------------------- the table
/** The table that mission 4 began at (m4/where.ts): its middle lies 1.3 m before the place where he stands. He looks along -z, at the New Tower */
export const HOME = at(TABLE, 0, 0, 1.3);
export const HOME_MARKS: Marks = { start: mark(0.1, 0.05, 0.35), fong: mark(-0.75, 0, -2.35, 0.3), yun: mark(-1.75, 0, -1.1, 1.3), fei: mark(1.6, 0, -1.9, -0.9), door: mark(1.9, 0, 3.4, PI), kang: mark(1.55, 0, -0.35, -1.9) };

// ---------------------------------------------------------------- the switch hall
/** It lies beside the south end of Hum Street and as high, in free air over the drop: nobody sees it from outside, and it is there only while he is in it. He goes along -z in it, and in the city southwards */
export const SWITCH = new Doorway(V(45, 215, -95.8), PI);
/** the street's door that leads into it, and where he comes out again if he leaves it */ export const STREET_DOOR = (([x, y, z]) => ({ x, y, z }))(spot(43.9, 1.85, 0.05));
/** where the gate hangs, its lock, and the rifle's post */ export const GATE = { x: 0, y: 1.5, z: -12.2, hx: 1.3, hy: 1.5, hz: 0.12 } as const, LOCK = V(1.75, 1.2, -8.5), POST = V(2.6, 4.5, -12.5);
/** the hall's end, with the strip's box under the board; and the way out by the cables */ export const TUNNEL = V(4.4, 0, -51.2), END = -53;
export const SWITCH_MARKS: Marks = { start: mark(0, 0.05, 27.5), bridge: mark(0, 0.05, 8.6), inside: mark(0, 0.05, -16.6), wu: mark(0.5, 0, -19.4, 0), row: mark(0, 0.05, -20), end: mark(0, 0.05, HALL.rows[4] + 1.4), strip: mark(-0.9, 0.05, -50.6), sits: mark(0.55, 0, -50.9, -1.9), tunnel: mark(TUNNEL.x - 0.6, 0.05, TUNNEL.z, PI / 2) };

// ---------------------------------------------------------------- the hole in the cliff, and the step
/** The rock over Hum Street's south end stands turned there: +z is out of it, over the gorge. The hole's sill is 43 m over the street, and 65 m over the theatre's terrace */
export const HOLE = new Doorway(V(86.9, 258, -91.6), Math.atan2(-0.85, 0.52));
/** (so far out that the lens has room behind him) */ export const HOLE_MARKS: Marks = { start: mark(0, 0.05, 2.3, 0) };
/** before the red door, in its own metres: Kang on the landing, and he on the steps below him; and the lift that goes up on the other side of the gorge's air */
export const STEP_MARKS: Marks = { kang: mark(0.9, 0, 0.9, 0), step: mark(-0.3, -0.51, 2.5), lift: mark(13, -18, 27) };

// ---------------------------------------------------------------- nine o'clock
/** The low wall at the roof homes' south end, in the table's metres; and her place on it, 0.95 m high, on a coping of planks. The New Tower stands 70 m before it.
 *  Near the south corner: further east a mast and the next house stand before the tower, and a hut stands close behind the corner itself */
export const RIM = -10.3, PARAPET = at(TABLE, 4.7, 0, RIM + 9);
export const ROOF = { /** the wall Yun sits on */ edge: -9, high: 0.95 } as const;
export const ROOF_MARKS5: Marks = { roof: mark(-4.3, 0.05, 3.4), /* (left of her stands a block of concrete, 1.1 m high) */ yun: mark(-0.45, ROOF.high - 0.42, ROOF.edge + 0.05), tao: mark(0.45, 0.05, ROOF.edge + 1.15, PI - 0.55), fei: mark(1.35, 0, ROOF.edge + 1.2, PI - 0.6), /** where he waits for the goodnights: beside the block, for the hut stands too close behind the three */ talk: mark(-3, 0.05, ROOF.edge + 1.4), /** by her door, and at the wall with the strips: he comes by both from the way up */ peng: mark(-6.4, 0, 8.4, 1.9), glue: mark(-2.6, 0, 5.6, 1.2) };
/** where the way up from the terrace begins, and where it ends */ export const WAY_UP = ROOF_SPOTS['roof-door'].at, UP = ROOF_SPOTS.roof.at;
