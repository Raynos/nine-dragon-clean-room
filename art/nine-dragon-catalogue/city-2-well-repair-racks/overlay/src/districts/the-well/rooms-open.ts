// The Well's rooms at street level that one walks into (src/zone/rooms/open). Where each lies is said once, in the list of the cut through the city's houses (src/zone/city/cuts): a room is
// built to its box there, and so is as wide as its neighbours let it be. One list for whoever draws them, for the solids and for what one does in them.
import type { Stands } from '../../zone/people';
import { insideOf, peopleIn, type InsideAt } from '../../zone/rooms/open/inside';
import { FRONT, HIGH, WALL, makeRoom, type Made, type RoomLine } from '../../zone/rooms/open/room';
import { roomOfCard, thresholdOf, turnOf } from '../../zone/rooms/open/card-room';
import { indoors } from './indoors';
import { AT, round } from './where';
import { refitRepairRacks } from './repair-rack';

/** `front`: m, how wide the house is, whose own wall stays 0.6 m on either side; `box`: m, half the width and depth of its box, and how far its middle lies to the right of the house's */
interface House { angle: number; foot: number; r: number; kind: RoomLine['kind']; seed: number; wide: number; box: readonly [half: number, deep: number, aside: number]; /** RoomLine.flip */ flip?: boolean }
const HOUSES: readonly House[] = [
  { angle: -174.37, foot: -15, r: 38.6, kind: 'repair', seed: 20, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: -163.119, foot: -15, r: 38.6, kind: 'teahouse', seed: 27, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: -129.368, foot: -15, r: 38.6, kind: 'herbs', seed: 34, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: -118.126, foot: -15, r: 38.6, kind: 'roast', seed: 41, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: -106.881, foot: -15, r: 38.6, kind: 'repair', seed: 48, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: -95.63, foot: -15, r: 38.6, kind: 'home', seed: 55, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: -84.37, foot: -15, r: 38.6, kind: 'cakes', seed: 62, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: -73.119, foot: -15, r: 38.6, kind: 'teahouse', seed: 69, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: -39.377, foot: -15, r: 38.6, kind: 'fish', seed: 76, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: -28.126, foot: -15, r: 38.6, kind: 'home', seed: 83, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: -16.881, foot: -15, r: 38.6, kind: 'hardware', seed: 90, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: -5.63, foot: -15, r: 38.6, kind: 'mahjong', seed: 97, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 5.63, foot: -15, r: 38.6, kind: 'teahouse', seed: 104, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 16.881, foot: -15, r: 38.6, kind: 'barber', seed: 111, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 28.126, foot: -15, r: 38.6, kind: 'tailor', seed: 118, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 39.377, foot: -15, r: 38.6, kind: 'fish', seed: 125, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 50.623, foot: -15, r: 38.6, kind: 'hardware', seed: 132, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 61.874, foot: -15, r: 38.6, kind: 'teahouse', seed: 139, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 73.119, foot: -15, r: 38.6, kind: 'tailor', seed: 146, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 84.37, foot: -15, r: 38.6, kind: 'fish', seed: 153, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 95.63, foot: -15, r: 38.6, kind: 'roast', seed: 160, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 106.881, foot: -15, r: 38.6, kind: 'herbs', seed: 167, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 118.126, foot: -15, r: 38.6, kind: 'home', seed: 174, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 129.375, foot: -15, r: 38.6, kind: 'noodles', seed: 6, wide: 6.68, box: [3.19, 3.92, 0], flip: true },
  { angle: 140.625, foot: -15, r: 38.6, kind: 'grocer', seed: 11, wide: 6.68, box: [3.19, 7.82, 0] },
  { angle: 151.874, foot: -15, r: 38.6, kind: 'shrine', seed: 195, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: 163.119, foot: -15, r: 38.6, kind: 'cakes', seed: 202, wide: 6.68, box: [3.19, 3.92, 0] },
  { angle: -174.367, foot: -33, r: 38.6, kind: 'cakes', seed: 301, wide: 6.63, box: [3.165, 3.92, 0] },
  { angle: -163.119, foot: -33, r: 38.6, kind: 'repair', seed: 308, wide: 6.63, box: [3.165, 3.92, 0] },
  { angle: -129.376, foot: -33, r: 38.6, kind: 'noodles', seed: 315, wide: 6.63, box: [3.165, 3.92, 0] },
  { angle: -84.367, foot: -33, r: 38.6, kind: 'herbs', seed: 322, wide: 6.63, box: [3.165, 3.92, 0] },
  { angle: -73.119, foot: -33, r: 38.6, kind: 'barber', seed: 329, wide: 6.63, box: [3.165, 3.92, 0] },
  { angle: -61.868, foot: -33, r: 38.6, kind: 'fish', seed: 336, wide: 6.63, box: [3.165, 3.92, 0] },
  { angle: -50.624, foot: -33, r: 38.6, kind: 'tailor', seed: 343, wide: 6.63, box: [3.165, 3.92, 0] },
  { angle: -39.386, foot: -33, r: 38.6, kind: 'teahouse', seed: 350, wide: 6.63, box: [3.165, 3.92, 0] },
  { angle: -28.132, foot: -33, r: 38.6, kind: 'hardware', seed: 357, wide: 6.63, box: [3.165, 3.92, 0] },
  { angle: 16.881, foot: -33, r: 38.6, kind: 'roast', seed: 386, wide: 6.63, box: [3.165, 3.92, 0] },
  { angle: 106.881, foot: -33, r: 38.6, kind: 'mahjong', seed: 371, wide: 6.63, box: [3.165, 3.92, 0] },
  { angle: 163.119, foot: -33, r: 38.6, kind: 'grocer', seed: 378, wide: 6.63, box: [3.165, 3.92, 0] },
  { angle: -174.379, foot: 0, r: 38.6, kind: 'fish', seed: 501, wide: 6.30, box: [2.75, 3.92, 0] },
  { angle: -151.868, foot: 0, r: 38.6, kind: 'barber', seed: 508, wide: 6.30, box: [2.75, 3.92, 0] },
  { angle: -129.376, foot: 0, r: 38.6, kind: 'grocer', seed: 515, wide: 6.30, box: [2.75, 3.92, 0] },
  { angle: -52.758, foot: 0, r: 38.6, kind: 'repair', seed: 522, wide: 3.90, box: [1.5499999999999998, 3.92, 0] },
  { angle: -26.001, foot: 0, r: 38.6, kind: 'teahouse', seed: 529, wide: 4.00, box: [1.5999999999999999, 3.92, 0] },
  { angle: 50.625, foot: 0, r: 38.6, kind: 'shrine', seed: 536, wide: 6.30, box: [2.75, 3.92, 0] },
  { angle: 106.868, foot: 0, r: 38.6, kind: 'cakes', seed: 543, wide: 6.30, box: [2.75, 3.92, 0] },
  { angle: 118.131, foot: 0, r: 38.6, kind: 'tailor', seed: 550, wide: 6.30, box: [2.75, 3.92, 0] },
  { angle: 129.376, foot: 0, r: 38.6, kind: 'herbs', seed: 557, wide: 6.30, box: [2.75, 3.92, 0] },
  { angle: 140.624, foot: 0, r: 38.6, kind: 'roast', seed: 564, wide: 6.30, box: [2.75, 3.92, 0] },
  { angle: 163.132, foot: 0, r: 38.6, kind: 'mahjong', seed: 571, wide: 6.30, box: [2.75, 3.92, 0] },
  { angle: 174.379, foot: 0, r: 38.6, kind: 'noodles', seed: 578, wide: 6.30, box: [2.75, 3.92, 0] },
];
export interface OpenRoom { made: Made; /** the middle of its threshold in the district's metres, and its turn */ foot: readonly [number, number, number]; turn: number }
/** Twenty-seven rooms in one street: whoever serves and three guests in each, not next to each other; only the noodle shop and the grocer by the stair are as full as they can be */
const fewer = (m: Made): Made => { const serves = m.stands.filter((p) => p.is === 'keeps' || p.is === 'cooks').slice(0, 1), rest = m.stands.filter((p) => !serves.includes(p)), n = Math.min(3, rest.length); return { ...m, stands: [...serves, ...Array.from({ length: n }, (_, i) => rest[Math.floor((i + 0.5) * rest.length / n)]!)] }; }, FULL = [129.375, 140.625];
const ROOMS: readonly OpenRoom[] = HOUSES.map((q) => { const [x, z] = round(q.angle, q.r), full = FULL.includes(q.angle); return { made: (full ? (m: Made): Made => m : fewer)(makeRoom({ id: `well ${q.angle}${q.foot === -15 ? '' : ` ${q.foot}`}`, kind: q.kind, seed: q.seed, hole: { wide: q.wide - 1.2, high: 2.6 }, wide: (q.box[0] - WALL) * 2, deep: q.box[1] - FRONT - WALL, high: HIGH, aside: q.box[2], ...(q.flip && { flip: true }), outside: q.kind === 'grocer' ? { sign: 3.25, cloth: 2.98 } : { sign: 3.25 } })), foot: [x, q.foot, z], turn: q.angle + 180 }; }).map((room) => ({ ...room, made: refitRepairRacks(room.made) }));
/** the room of the house whose front stands here, if it has one */
/** the heights they stand on */ export const FLOORS: readonly number[] = [...new Set(HOUSES.map((q) => q.foot))];
export const ringRooms = (): string[] => ROOMS.map((q) => q.made.line.id);
export const roomAt = (angle: number, foot: number): OpenRoom | undefined => ROOMS.find((_, i) => Math.abs(HOUSES[i]!.angle - angle) < 0.3 && Math.abs(HOUSES[i]!.foot - foot) < 0.1);
/** Rope burn, behind the front of the house at -61.9 degrees that was always shut (street.ts) */
const card = indoors.find((c) => c.id === 'rope-burn')!;
export const ROPE_BURN: OpenRoom = { made: roomOfCard(card, { wide: 2.3, high: 2.3 }), foot: thresholdOf(card, AT), turn: turnOf(card) };
/** what one does in them, in the city's metres */
export const insides = (): InsideAt[] => [...ROOMS.map(({ made, foot, turn }) => insideOf(made, [foot[0] + AT.x, foot[1] + AT.y, foot[2] + AT.z], turn)), { ...insideOf(ROPE_BURN.made, card.door.at, ROPE_BURN.turn), of: 'the-well', card }];
/** where it steams in them, in the district's metres */
export const STEAM = ROOMS.flatMap(({ made, foot: [x, y, z], turn }) => { const a = (turn * Math.PI) / 180, c = Math.cos(a), t = Math.sin(a); return made.steams.map((q) => ({ ...q, at: [x + c * q.at[0] + t * q.at[2], y + q.at[1], z - t * q.at[0] + c * q.at[2]] as const })); });
/** who is in them, room by room: whoever keeps each, and three guests at most */
export const tenants = (): Stands[][] => ROOMS.map(({ made, foot, turn }, i) => peopleIn(made, [foot[0] + AT.x, foot[1] + AT.y, foot[2] + AT.z], turn, `ring-shop-${i}`));
/** the rooms one walks into from the ring street, in the city's metres: for the light they throw out (zone/rooms/open/street-light.ts) */
export const streetRooms = (): OpenRoom[] => [...ROOMS.map((q) => ({ ...q, foot: [q.foot[0] + AT.x, q.foot[1] + AT.y, q.foot[2] + AT.z] as const })), { ...ROPE_BURN, foot: card.door.at }];
