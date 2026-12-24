// Where mission 14 lies in the city: its street is the White Wards' own (src/districts/white-wards), and its three rooms hang on the outside of the clinic's round wall, level
// with the white door: the ward in the east, from its far door the corridor round the north, and at the end of it the white room. Nothing of the city's stands out there
// (measured: free from 34 m to 48 m from the tower's middle, all the way round, over 343.5 m). They are solid and drawn only while he is in them.
import type { Vec } from '../../core/hook';
import type { Game } from '../../../pages/one/types';
import { AT, floorOf } from '../../districts/white-wards/where';
import { Doorway } from '../m3/where';

const RAD = Math.PI / 180;
/** the floor of all three: the white door's */
export const LEVEL = AT.y + floorOf(13);
/** the ward's zero and the white room's; their axes are the city's */
export const WARD_AT = new Doorway({ x: AT.x + 38.8, y: LEVEL, z: AT.z + 8.7 }), WHITE_AT = new Doorway({ x: AT.x - 41, y: LEVEL, z: AT.z - 8 });

/** The corridor is bent: straight pieces of 15 degrees each, as the tower has bays. Told along it: `s` metres on from its first wall, `x` metres out from its middle line */
export const BEND = { /** m from the tower's middle to the middle line */ r: 36, /** where it begins (degrees, as the bays count), and how many pieces; it goes on the way the numbers fall */ from: 330, turn: 15, many: 8 } as const;
/** how long a piece is on its middle line, and so the whole */
export const PIECE = 2 * BEND.r * Math.tan((BEND.turn / 2) * RAD), WHOLE = PIECE * BEND.many;
const middle = (i: number): number => (BEND.from - (i + 0.5) * BEND.turn) * RAD, piece = (i: number): number => Math.max(0, Math.min(BEND.many - 1, i));
/** a point of a piece in the city: `along` metres on from the piece's own middle */
export function inPiece(i: number, along: number, x: number, y = 0): Vec { const a = middle(i), c = Math.cos(a), s = Math.sin(a), r = BEND.r + x; return { x: AT.x + c * r + s * along, y: LEVEL + y, z: AT.z + s * r - c * along }; }
/** how a piece is turned: a thing drawn with x outwards and z back towards the first wall stands right with that yaw (rad) */
export const yawOf = (i: number): number => -middle(i);
/** and so far along the whole, in the city */
export function onBend(s: number, x: number, y = 0): Vec { const i = piece(Math.floor(s / PIECE)); return inPiece(i, s - (i + 0.5) * PIECE, x, y); }
/** the yaw of whoever goes on along it there */
export const facesOn = (s: number): number => { const a = middle(piece(Math.floor(s / PIECE))); return Math.atan2(Math.sin(a), -Math.cos(a)); };
/** and back: how far along a point of the city is, and how far out */
export function ofBend(p: Vec): { s: number; x: number } {
  const dx = p.x - AT.x, dz = p.z - AT.z, a = (((Math.atan2(dz, dx) / RAD) % 360) + 360) % 360, i = piece(Math.floor((BEND.from - a) / BEND.turn)), m = middle(i), c = Math.cos(m), s = Math.sin(m); return { s: (i + 0.5) * PIECE + dx * s - dz * c, x: dx * c + dz * s - BEND.r };
}

/** the city's own game, behind a room's: a fight, his hand and his arms are told in the city's metres */
const outer = new WeakMap<Game, Game>();
export const within = (room: Game, city: Game): Game => { outer.set(room, city); return room; };
export const cityOf = (game: Game): Game => outer.get(game) ?? game;
