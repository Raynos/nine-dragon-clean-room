// The rooms behind the plain city's fronts: which kind a bay of a front (src/fronts/form.ts) gets, how large it is, and the part that draws it (src/fronts/parts/rooms.ts signs it in).
import type { Bay, Fill, Gives, Here, Home, Stand as Place } from '../../../fronts/form';
import type { Solid } from '../../../core/place';
import type { Trade } from '../../../look/doors/fronts';
import type { Block } from '../../../look/kit/block';
import type { KindId } from './kinds';
import { FRONT, HIGH, WALL, drawRoom, inCity, makeRoom, type Made, type RoomLine } from './room';

const TRADE: Partial<Record<Trade, KindId>> = { noodles: 'noodles', roast: 'roast', herbs: 'herbs', tea: 'teahouse', fruit: 'grocer', electric: 'repair', tailor: 'tailor', coats: 'tailor', hardware: 'hardware', smith: 'hardware', cakes: 'cakes', fish: 'fish' };
/** what is behind a house door: mostly homes; some rooms are for playing, some a small shrine, a workshop is a tailor's or a mender's */
const homeOf = (home: Home, seed: number, wide: number): KindId => { const k = (seed >>> 3) % 12; return home === 'mahjong' && wide > 2 ? 'mahjong' : home === 'workshop' ? (k % 2 ? 'tailor' : 'repair') : home === 'living' && k < 2 && wide > 2 ? 'mahjong' : home === 'corridor' || (home === 'living' && k === 2) ? 'shrine' : home === 'living' && k === 3 ? 'barber' : 'home'; };
/** the room of a bay, or nothing: a bay without a hole, a shut door, or less than a counter's depth behind the wall (1 m from its face). `deep`: from the wall's face, what form.ts calls `here.deep` */
export function roomOf(id: string, bay: Pick<Bay, 'fill' | 'hole' | 'wide' | 'high' | 'seed'>, deep: number): RoomLine | undefined {
  const { fill, hole } = bay, inside = Math.min(7, deep) - FRONT - WALL; if (!hole || inside < 0.56) return undefined; const kind = fill.is === 'shop' ? TRADE[fill.trade] ?? 'grocer' : fill.is === 'door' && fill.home ? homeOf(fill.home, bay.seed, bay.wide - WALL * 2) : undefined; if (!kind) return undefined;
  return { id, kind, seed: bay.seed, hole: { wide: hole.wide, high: hole.high }, wide: bay.wide - WALL * 2, deep: inside, high: Math.max(hole.high + 0.02, Math.min(HIGH, bay.high - WALL - 0.05)), aside: bay.wide / 2 - hole.x - hole.wide / 2, ...(fill.is === 'shop' && !fill.enter && { served: true }) };
}
const DOES: Record<Made['stands'][number]['is'], Place['does']> = { keeps: 'keeps', cooks: 'cooks', buys: 'buys', sits: 'sits', leans: 'leans' };
export function roomIn(b: Block, _fill: Fill, bay: Bay, here: Here): Gives | void {
  const line = roomOf(`${bay.col} ${bay.row}`, bay, here.deep); if (!line) return; const made = makeRoom(line); drawRoom(b.walls, made);
  return { solids: inCity(made.solids, [0, 0, 0], 0).map((s): Solid => ({ ...s, tone: 'wall', inside: true }) as Solid), stands: made.stands.map((p) => ({ at: p.at, turn: p.turn, does: DOES[p.is] })) };
}
