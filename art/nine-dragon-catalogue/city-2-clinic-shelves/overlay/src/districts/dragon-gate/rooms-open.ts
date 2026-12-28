// The rooms of Dragon Gate Square that one walks into from the square (src/zone/rooms/open). So far one: Black eyes, behind the middle of the fourth house in the east. On either side of it, where the
// wall would be blank, somebody sells over a counter: herbs and fish, as in the shops that were painted there.
import type { Block } from '../../look/kit/block';
import type { InsideAt } from '../../zone/rooms/open/inside';
import { insideOf } from '../../zone/rooms/open/inside';
import { roomOfCard, thresholdOf, turnOf } from '../../zone/rooms/open/card-room';
import { refitClinicShelves } from '../../zone/rooms/open/clinic-shelves';
import { WALL, drawRoom, makeRoom, shadeIn, solidIn, type Made } from '../../zone/rooms/open/room';
import type { Shape, V3 } from '../../look/parts/shape';
import { indoors } from './indoors';
import { COUNTERS, WAY_IN } from './plan';

const card = indoors.find((c) => c.id === 'black-eyes')!, EYES = refitClinicShelves(roomOfCard(card, WAY_IN)), [x, y, z] = thresholdOf(card), turn = turnOf(card);
interface Lies { made: Made; foot: V3 }
/** (nobody goes in there, so the house behind stays as solid as it is) */
const SERVED: readonly Lies[] = COUNTERS.map((c, i): Lies => ({ foot: [x, y, z + c.off], made: makeRoom({ id: `${card.id} beside ${i}`, kind: c.kind, seed: 21 + i, hole: { wide: c.wide, high: WAY_IN.high }, wide: c.wide + 0.9 - WALL * 2, deep: 1.05, high: 2.58, served: true }) }));
const ALL: readonly Lies[] = [{ made: EYES, foot: [x, y, z] }, ...SERVED];
export function openRooms(b: Block, phone = false, near?: Shape): void { for (const { made, foot } of ALL) b.walls.at(foot, turn, () => { drawRoom(b.walls, made, phone, near); }); }
export const openStops = (): ReturnType<typeof solidIn> => solidIn(EYES, [x, y, z], turn);
export const openShade = (): ReturnType<typeof shadeIn> => shadeIn(EYES, [x, y, z], turn);
export const insides = (): InsideAt[] => [{ ...insideOf(EYES, [x, y, z], turn), of: 'dragon-gate', card }, ...SERVED.map(({ made, foot }) => insideOf(made, foot, turn))];
