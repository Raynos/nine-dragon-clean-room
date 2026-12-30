// A room one can go into, as a card of data: src/districts/<id>/indoors.ts exports `indoors: readonly RoomCard[]`, and the part src/zone/open/rooms.ts does the rest.
//
// WHERE IT LIES. Inside one solid of the city, the house behind its door, a storey or more up. While he is in, that solid is out of his way and the room's
// own floor, walls and things are there instead (within.ts). So nothing of the city is cut for it, and rooms of one house may even overlap: one is open at a time.
//
// MEASURES. Metres. In the room x runs to the right and z towards its door, as seen by whoever stands at the back and looks to the door: the middle of the
// floor is 0, 0, the door is in the wall at z = deep / 2. Turns are degrees, 0 looks to the door.
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import type { Pose } from '../../crowd/poses';
import type { BaseId, Grade } from '../../game/items';
import type { Look, Taste } from '../../look/things/thing';
import type { StreetVoiceId } from '../../town/lines';
import type { Front } from './front';
import type { Hands } from './hands';

export type RGB = readonly [number, number, number];
export type Side = 'door' | 'back' | 'left' | 'right';
/** `it`: the name of a look in src/look/things ('iron bed'), or a look of the room's own (own.ts has a window and some more). `at`: its middle on the floor, or `up` over it. `thin`: he walks through it */
export interface Piece { it: string | Look; at: readonly [x: number, z: number]; turn?: number; up?: number; seed?: number; thin?: true; /** clips for the local roll */ prints?: true }
export interface Bulb { at: readonly [x: number, y: number, z: number]; colour: RGB; /** candela: 3 to 9 in a room of 3 by 4 m */ power: number; /** a light nobody sees hang there: what the walls would throw back. There is no other light in here, so without one the corners are black. It throws no shadow */ bare?: true }
/** What he can do in it. One of `says` is told each time, the next one the next time. `coins` lie there once and for all. `sit`: he sits there until he moves.
 *  `to`: a way on to somewhere else, a place in the city's metres */
export interface Does { id: string; at: readonly [x: number, z: number]; word: string; says?: readonly string[]; coins?: number; /** and this to wear, once and for all */ gives?: { base: BaseId; grade: Grade }; sit?: { up: number; turn: number; /** where, if not where he stands when he is asked: in a tub */ at?: readonly [x: number, z: number] }; /** a small thing he does with his hands (things-to-do.ts), and where it stands: its foot, and which way its front looks. `coins` are for having done it, the first time; `says` only when it has no words of its own */ hands?: { what: Hands; at: readonly [x: number, y: number, z: number]; turn?: number }; to?: { at: Vec; facing: number } }
/** who is at home: nobody has a name */
export interface Lives { at: readonly [x: number, z: number]; turn: number; does: 'stand' | 'sit'; seat?: number; seed: number; child?: true; /** which of the street's people it is, and so the body (src/town/looks.ts): 'granny', 'bun' a woman of fifty, 'shop' a young one, 'skewer' and 'porter' younger men; without it an old man in a straw hat */ voice?: StreetVoiceId; pose?: Pose; /** hours of the city's day when they are in; always without it */ hours?: readonly [number, number] }
export interface RoomCard {
  /** Nobody finds it yet: its door isn't there, or nobody has been through it by keys. On the dev server `&rooms=1` opens it, and a walk takes the word out (`sets`) */ shut?: true;
  /** it stands open at street level (open/card-room.ts): one walks in, and it is no room of zone/open/rooms.ts */ street?: true;
  /** never changes once it is out: the save goes by it */ id: string;
  /** what stands at the top when he comes in */ name: string;
  /** the one thing that is true of this room and of no other. For us, and for the check that no two are alike */ only: string;
  /** the middle of its door at the foot, in the city's metres, and the way out through it (radians, as a hero faces) */ door: { at: readonly [number, number, number]; out: number };
  /** m: its floor over the door's foot; how far behind the front its door wall stands (1); and how far to the right of the door its middle lies */ up: number; behind?: number; aside?: number;
  size: readonly [wide: number, deep: number, high: number];
  /** what walls, floor and ceiling wear (src/look/things/room.ts, FINISHES) and which of that kind */ taste: Taste; finish?: number;
  /** an open door with a sign and a lamp of its own (front.ts); without it only the small brass sign hangs there */ front?: Front;
  /** what one hears in it now and then: a sound of the game (src/audio/types.ts), and about so many seconds from one to the next */ hum?: { id: string; every: number };
  /** a room of the kit (kinds.ts): of which kind, whose, and what lies in it. For the check that no two of a kind are alike */ kit?: { kind: string; who: string; find: string; /** which thing for his hands, and which there are for this kind */ game?: string; games?: readonly string[] };
  lamps: readonly Bulb[]; pieces: readonly Piece[]; lives?: readonly Lives[]; does: readonly Does[];
}

/** four at most: so many lamps of nobody's the city keeps for it (src/zone/city/indoors.ts) */
export const LAMPS = 4;
/** how thick its floor and walls are as something solid, and how wide its doorway is */
export const THICK = 0.3, DOORWAY = 1;
const sideways = (c: RoomCard): Vec => ({ x: Math.cos(c.door.out), y: 0, z: -Math.sin(c.door.out) });
/** he stands before that door: on its side, within 4 m, and on its floor */
export function faces({ at: [x, y, z], out }: RoomCard['door'], p: Vec): boolean { const dx = p.x - x, dz = p.z - z, on = dx * Math.sin(out) + dz * Math.cos(out); return on > 0 && on < 4 && Math.abs(dx * Math.cos(out) - dz * Math.sin(out)) < 4 && Math.abs(p.y - y) < 1; }
/** the middle of its floor, in the city's metres */
export function middle(c: RoomCard): Vec { const { at: [x, y, z], out } = c.door, r = sideways(c), d = (c.behind ?? 1) + c.size[1] / 2, a = c.aside ?? 0; return { x: x - Math.sin(out) * d + r.x * a, y: y + c.up, z: z - Math.cos(out) * d + r.z * a }; }
/** a place in it, in the city's metres */
export function placeIn(c: RoomCard, x: number, z: number, up = 0): Vec { const m = middle(c), { out } = c.door, r = sideways(c); return { x: m.x + r.x * x + Math.sin(out) * z, y: m.y + up, z: m.z + r.z * x + Math.cos(out) * z }; }
/** and back: where in the room that place is */
export function into(c: RoomCard, p: Vec): { x: number; y: number; z: number } { const m = middle(c), { out } = c.door, r = sideways(c), dx = p.x - m.x, dz = p.z - m.z; return { x: dx * r.x + dz * r.z, y: p.y - m.y, z: dx * Math.sin(out) + dz * Math.cos(out) }; }
/** is that place in it? `more`: m beyond its walls too */
export function holds(c: RoomCard, p: Vec, more = 0): boolean { const q = into(c, p), [w, d, h] = c.size; return Math.abs(q.x) < w / 2 + more && Math.abs(q.z) < d / 2 + more && q.y > -0.6 - more && q.y < h + more; }
/** Its whole space as one solid, its walls and floor included: this has to lie inside one solid of the city */
export function hull(c: RoomCard): BoxCol { const m = middle(c), [w, d, h] = c.size, t = c.door.out / 2; return { x: m.x, y: m.y + h / 2, z: m.z, hx: w / 2 + THICK, hy: h / 2 + THICK, hz: d / 2 + THICK, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; }
/** where he stands when he has come in, and which way he looks; and before the door again, outside */
export const comesIn = (c: RoomCard): { at: Vec; facing: number } => ({ at: placeIn(c, 0, c.size[1] / 2 - 0.7, 0.02), facing: c.door.out + Math.PI });
export const goesOut = (c: RoomCard): { at: Vec; facing: number } => { const { at: [x, y, z], out } = c.door; return { at: { x: x + Math.sin(out) * 0.9, y: y + 0.05, z: z + Math.cos(out) * 0.9 }, facing: out }; };
