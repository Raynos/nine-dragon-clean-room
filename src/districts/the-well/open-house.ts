// A house of The Well whose ground floor is a real room (rooms-open.ts): what its front leaves open, and what stands behind it. For the first street, the ring across from it and the two below.
import { ROOMS_ON_PHONE, drawRoom, inCity, plugIn, shadeIn, solidIn } from '../../zone/rooms/open/room';
import type { Set4 } from './own';
import type { OpenRoom } from './rooms-open';

/** the room of a front, or nothing on a phone, which keeps the painted one: the house is solid there again */
export const opens = (s: Set4, q: OpenRoom | undefined): OpenRoom | undefined => { if (!q || !s.phone || ROOMS_ON_PHONE) return q; const plug = plugIn(q.made, q.foot, q.turn); s.solids.push(...plug); s.light.push(...plug.map(({ x, y, z, hx, hy, hz }) => ({ x, y, z, hx, hy, hz, yaw: (q.turn * Math.PI) / 180, inside: true as const }))); return undefined; };
/** the hole in its front (house.ts, House.way): where its middle lies, how wide and how high */
export const wayOf = ({ made: { line: { hole } } }: OpenRoom): readonly [number, number, number] => [0, hole.wide, hole.high];
/** the room one walks into behind it: what is drawn, what stops him and what throws a shade */
export function standsOpen(s: Set4, { made, foot, turn }: OpenRoom): void { drawRoom(s.shape, made, s.phone, s.near); s.solids.push(...solidIn(made, foot, turn)); s.light.push(...shadeIn(made, foot, turn)); if (made.line.outside) s.veils.push(...inCity([hangsBefore(made)], foot, turn)); }
/** the tin over its two bulbs, or its cloth: as wide, as low and as far out over the way as it is drawn (room.ts) */
const hangsBefore = ({ line: { hole, outside } }: OpenRoom['made']): { at: [number, number, number]; half: [number, number, number] } => (outside?.cloth ? { at: [0, outside.cloth - 0.21, 0.6], half: [hole.wide / 2 + 0.2, 0.21, 0.58] } : { at: [0, 2.43, 0.5], half: [hole.wide * 0.36, 0.05, 0.34] });
