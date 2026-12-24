// Where The Burying lies in the city: Temple Street's ledge and its burial door (src/districts/temple-street/where.ts: q across it, + to the gorge, s along it). Its beats keep the
// metres of their own; each has a frame here that says where its zero lies and how it is turned.
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { LOFT } from '../../districts/temple-street/loft';
import { BURIAL, TURN, toCity, toHollow } from '../../districts/temple-street/where';
import { Doorway } from '../m3/where';
import { IN } from '../../districts/red-door/frame';
import { spot } from '../../look/street/where';
import { DOORS } from './street';

const PI = Math.PI, RAD = PI / 180, V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** the middle of the way in the metres of both frames, how high the ledge lies in them, and the place before the wall: three steps up */
export const MID = -11.3, UP = 1.02, STEPS = { many: 3, rise: 0.17, run: 0.45, from: 27 } as const, TOP = UP + STEPS.many * STEPS.rise;
/** m from the rock's edge of the ledge to the middle of the way they carry him: between the columns and the railing */ const ALONG = 4;
/** The way along the ledge, from the candle makers' arcade to the south: +x is along it, +z to the rock */
export const LEG = new Doorway(toCity(ALONG + MID, -UP, -17.9), TURN * RAD - PI / 2);
/** the last of it, between two columns to the burial door: +x is to the rock. The door lies at x 35 */
export const WALL = new Doorway(toCity(35 + BURIAL.q, -UP, BURIAL.s + 0.25 + MID), TURN * RAD + PI);
/** where the way turns to the rock, in the metres of the first frame */ export const CORNER = BURIAL.s + 0.25 + 17.9;

/** a place of the hollow as a mark: 0 looks south along it, 90 out to the gorge, -90 to the rock */
const on = (q: number, s: number, turn: number, y = 0): Mark => ({ at: toCity(q, y + 0.05, s), facing: (TURN + turn) * RAD });
/** The street of the hats (hats.ts, `groundOf`). He comes from the burial door and goes north; the marksman lies in the incense makers' loft. By the barber's he comes out of the bay
 *  behind the shields; the stair goes up beside the coil maker's */
export const HATS: Readonly<Record<string, Mark>> = {
  hats: on(3.4, 16.8, 180), 'hats-shield-1': on(3.1, 3.4, 0), 'hats-shield-2': on(4.3, 3.4, 0), 'hats-baton-1': on(1.6, -1.6, 0), 'hats-baton-2': on(5.2, -1.6, 0), 'hats-rifle': on(-4.9, -11.9, 24, LOFT.y), 'hats-foot': on(-2.6, -12, 0),
  'hats-barber': on(-2.75, DOORS.barber, -90), 'hats-barber-out': on(-6.4, -4.2, 90), 'hats-stair': on(-2.75, DOORS.stair, -90), 'hats-stair-out': on(-7.6, -11.3, 100, LOFT.y), 'hats-exit': on(2.25, -28, 180),
};
/** the two closed places of the mission's own. The temple's yard lies where neither the city nor its rock has anything, below the ledge and behind it; the roofs over it in free air, seen by nobody who isn't on them */
/* (both in line with the city: nobody sees how they lie, and whatever way somebody faces is then the same in both metres) */ export const YARD_AT = new Doorway(V(-171.6, 94, 49.4), 0), ROOFS_AT = new Doorway(V(-78, 194, 112), 0);
/** Noon, where the theatre stood (districts/red-door/fallen.ts): x along the terrace, z away from the gorge, 0 the two chairs. Between the treads up the heap and the drop at the south end there are 6 m, and from the rail
 *  to Kang's door 6: so the planks lie over the rail, and the street sits in three rows */
export const NOON = new Doorway((([x, y, z]) => V(x, y, z))(spot(28, 10.3)), IN), NOON_MARKS: Readonly<Record<string, Mark>> = { start: { at: V(-2.7, 0.05, 0.9), facing: PI }, seat: { at: V(-0.42, 0.05, 0.75), facing: PI } };
/** the gate he goes in by, and stands before again */ export const GATE = on(-4.4, 49.4, 0), BACK = on(-4.4, 48.6, 180);
/** where he stands when all of it is over: on along the ledge to the north. Before the gate the coffin thieves have their ground, and between it and here the grave robbers */ export const AFTER = on(2.6, 20.5, 180);
/** where the burying gathers: at the head of the wall stair, in the arcade */ export const GATHERS = on(2.4, -25.6, 0);
/** at the burial door, where he goes on after it */ export const BESIDE = on(1.6, 14.3, -90);
/** he takes hold of the coffin's front, under the arcade */ export const LEG_MARKS: Readonly<Record<string, Mark>> = { start: { at: V(-5.4, UP + 0.05, MID), facing: PI / 2 } };
/** a place of the hollow on the way they carry him, or where the street of the hats is fought over: whoever stands or walks there is not there meanwhile */
export const inTheWay = (p: Vec): boolean => { const { q, s } = toHollow(p); return Math.abs(p.y - LEG.at.y - UP) < 2.5 && ((q > 1.4 && q < 6.8 && s > -30 && s < 18.5) || (q > -11 && q <= 1.4 && s > 10.5 && s < 18.5)); };
