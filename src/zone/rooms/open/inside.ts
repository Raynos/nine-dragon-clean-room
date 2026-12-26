// What one can do in an open room, told in the city's metres: a district lists its rooms as `inside` of its Ground, and zone/open/open-rooms.ts asks for each at the thing itself.
import type { Vec } from '../../../core/hook';
import type { Stands } from '../../people';
import { placeIn, type RoomCard } from '../card';
import { KINDS, type KindId } from './kinds';
import { ROOMS_ON_PHONE, type Made } from './room';

export interface InsideAt {
  /** the room's name, and what it is */ id: string; kind: KindId | 'card'; name: string; /** where he stands for it, and who serves there */ at: Vec; by: Vec; word: string; /** stools he may take */ seats: readonly { at: Vec; facing: number; up: number }[];
  /** a room of indoors.ts: what one does in it is on its card. `of`: its district's folder, for what is kept of it */ card?: RoomCard; of?: string;
  /** a phone has the painted front there instead (ROOMS_ON_PHONE) */ painted?: true;
}
/** so many who sit in a room at most */
const GUESTS = 3;
export function insideOf(made: Made, foot: readonly [number, number, number], turn: number): InsideAt {
  const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at = ([x, y, z]: readonly [number, number, number]): Vec => ({ x: foot[0] + c * x + s * z, y: foot[1] + y + 0.03, z: foot[2] - s * x + c * z }), use = made.uses[0]!, by = made.stands.find((p) => p.is === 'keeps' || p.is === 'cooks') ?? { at: [0, 0, -1] as const }, { id, kind } = made.line;
  return { id: id.replace(' ', '-'), kind, name: kind === 'card' ? id : KINDS[kind].name.replace(/^./, (l) => l.toUpperCase()), ...(kind !== 'card' && !ROOMS_ON_PHONE && { painted: true as const }), at: at(use.at), by: at(by.at), word: use.word, seats: kind === 'card' ? [] : /* (the first of them are the guests') */ made.stands.filter((p) => p.is === 'sits' && p.seat !== undefined).slice(GUESTS, GUESTS + 3).map((p) => ({ at: at(p.at), facing: a + p.turn * Math.PI / 180, up: p.seat! })) };
}
/** whoever lives in a room of an indoors.ts, for the `people` of its district: there all day like everybody in the street, and not only while he is in */
export const peopleOf = (c: RoomCard): Stands[] => (c.lives ?? []).map((l, i) => ({ id: `${c.id}-${i}`, at: placeIn(c, l.at[0], l.at[1], 0.03), facing: c.door.out + l.turn * Math.PI / 180, does: l.pose ?? (l.does === 'sit' ? 'sit' : undefined), role: l.does === 'sit' ? 'sitter' : i ? 'customer' : 'vendor', voice: l.voice ?? 'tiles', dry: true, snug: true, ...(l.does === 'sit' && { seat: l.seat ?? 0.45 }), ...(l.child && { child: true }), ...(l.hours && { hours: l.hours }), ...(!i && c.kit && { name: c.kit.who }) }));
const HANDS: Readonly<Partial<Record<KindId | 'card', Stands['does']>>> = { noodles: 'pot', roast: 'pot', cakes: 'sell' };
/** The people of a room of a kind, by the places its plan keeps free for them: whoever keeps it and works, up to `many` guests who sit, and one who buys */
export function peopleIn(made: Made, foot: readonly [number, number, number], turn: number, id: string, many = GUESTS): Stands[] {
  const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), { kind } = made.line, eats = kind === 'noodles' || kind === 'roast' || kind === 'cakes'; let sat = 0, serve = 0, bought = false; const out: Stands[] = [];
  made.stands.forEach((p, i) => {
    const { is, at: [x, y, z] } = p, at = { x: foot[0] + c * x + s * z, y: foot[1] + y + 0.03, z: foot[2] - s * x + c * z }, one = (does: Stands['does'], role: Stands['role'], more: Partial<Stands> = {}): void => { out.push({ id: `${id}-${i}`, at, facing: a + p.turn * Math.PI / 180, does, role, dry: true, snug: true, ...(!ROOMS_ON_PHONE && { desk: true as const }), ...more }); };
    if (is === 'keeps' || is === 'cooks') /* (the city has two bodies with an apron, one of each voice: two who asked for the same one, and the second stood there as a guard with cap and strap) */ one(HANDS[kind] ?? 'sell', 'vendor', { voice: serve++ % 2 ? 'bun' : 'skewer' }); else if (is === 'sits') { if (sat < many && (sat < 2 || p.seat !== undefined)) { one(eats ? 'eat' : 'cup', 'sitter', { seat: p.seat ?? 0.45 }); sat++; } } else if (is === 'buys' && !bought && !sat) { bought = true; one('haggles', 'customer'); }
  });
  return out;
}
