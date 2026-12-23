// D7, The Well, its western deck: the Long Line. Written in the metres of The Well (../the-well/where.ts), its floor is that street's.
import type { Mark } from '../../../pages/one/types';
import type { V3 } from '../../look/parts/shape';
import { AT, RAD, toCity } from '../the-well/where';

/** the deck's middle line: from The Well's yard, the bend between the two great piers, to its end before the cliff, which cuts slantwise into the city's own deck. `half` its width, `wire` how high the line hangs and `aside` how far from the middle; a trestle `every` so many metres */
export const LINE = [[-51.4, -4.7], [-97, -4.7], [-151.6, -29.82]] as const, DECK = { half: 4, wire: 3.95, aside: 1.55, every: 7.4 } as const;
export const LEGS = [0, 1].map((i) => { const [ax, az] = LINE[i]!, [bx, bz] = LINE[i + 1]!, long = Math.hypot(bx - ax, bz - az); return { ax, az, long, from: i ? Math.hypot(LINE[1][0] - LINE[0][0], LINE[1][1] - LINE[0][1]) : 0, dx: (bx - ax) / long, dz: (bz - az) / long, turn: Math.atan2(bx - ax, bz - az) / RAD }; });
export const BEND = LEGS[0]!.long, LONG = BEND + LEGS[1]!.long;
/** The deck turns to the right there, so every line on the left of the middle runs on past the bend, and one on the right ends before it: by so much for each metre aside */
export const MITRE = Math.tan((Math.abs(LEGS[1]!.turn - LEGS[0]!.turn) * RAD) / 2);
const legOf = (m: number) => LEGS[m <= BEND ? 0 : 1]!;
/** a point so many metres along the deck, and so many to the right of whoever walks west */
export const along = (m: number, by = 0, y = 0): V3 => onLeg(legOf(m), m, by, y);
/** the same on the straight line of one leg, past its end as well */
export function onLeg(l: (typeof LEGS)[number], m: number, by: number, y = 0): V3 { const k = m - l.from; return [l.ax + l.dx * k - l.dz * by, y, l.az + l.dz * k + l.dx * by]; }
/** the same in the city, looking `turn` degrees off west: 90 to the right, 180 home */
export const mark = (m: number, by: number, turn: number, y = 0.05): Mark => { const [x, , z] = along(m, by); return { at: toCity(x, y, z), facing: (legOf(m).turn - turn) * RAD }; };
/** Where the city's west stair touches the deck, on the right: up to Kitchen Line, down to Coffin Row. Shut until that stair is a place of its own. Its flight comes in slantwise, so
 *  the gap is 4.8 m along the railing and 3.6 m across the flight */
export const STAIR = { m: BEND + 51.5, half: 2.4 } as const;
/** the trestles of the line: how far along, and which way */
export const TRESTLES = LEGS.flatMap((l) => { const n = Math.round((l.long - 2) / DECK.every); return Array.from({ length: n + 1 }, (_, k) => ({ m: l.from + 1 + (k * (l.long - 2)) / n, turn: l.turn })); });
/** the wire hangs a little between two trestles */
export function wireAt(m: number): number { const i = TRESTLES.findIndex((t) => t.m >= m), a = TRESTLES[i - 1], b = TRESTLES[i]; if (!a || !b) return DECK.wire; const k = (m - a.m) / (b.m - a.m); return DECK.wire - 0.88 * k * (1 - k); }
