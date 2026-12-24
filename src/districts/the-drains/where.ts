// Where the Drains lie in the city: their own z goes into the rock behind Black Streets, from the hatch in the bay after the twelfth arch. Their walkways' floor is 8 m under that street.
import type { Mark } from '../../../pages/one/types';
import type { Solid } from '../../core/place';
import { HEAD, STAIR, TOP } from '../../dungeons/drains/where';
import { Doorway } from '../../one/m3/where';
import { FLOOR, city, turnOf } from '../black-streets/where';

/** the hole in the street, in the twelfth arch's frame: x from, to; z from the back to the front, where the stair begins. The city's slab lies x 1.99 to 5.99, z -4.17 to 1.03 */
export const BAY = 12, HOLE = { x: 4.4, half: STAIR.half, z0: -3.95, z1: -0.9 } as const;
const [hx, , hz] = city(BAY, HOLE.x, HOLE.z1), out = (turnOf(BAY) + 180) * Math.PI / 180;
export const DRAINS = new Doorway({ x: hx - Math.sin(out) * HEAD, y: FLOOR - TOP, z: hz - Math.cos(out) * HEAD }, out);
/** degrees, as Shape.at turns */ export const TURN = turnOf(BAY) + 180;
export const there = ({ at, facing }: Mark): Mark => ({ at: DRAINS.to(at.x, at.y, at.z), facing: facing + DRAINS.out });
/** a box of the dungeon's own metres as the city has it: turned, or the box round it */
export const turned = (b: Solid): Solid => ({ ...b, ...DRAINS.to(b.x, b.y, b.z), rot: { x: 0, y: Math.sin(DRAINS.out / 2), z: 0, w: Math.cos(DRAINS.out / 2) } });
interface Box { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } }
export function round({ min: a, max: b }: Box): Box { const all = [a.x, b.x].flatMap((x) => [a.z, b.z].map((z) => DRAINS.to(x, 0, z))), xs = all.map((p) => p.x), zs = all.map((p) => p.z); return { min: { x: Math.min(...xs), y: DRAINS.at.y + a.y, z: Math.min(...zs) }, max: { x: Math.max(...xs), y: DRAINS.at.y + b.y, z: Math.max(...zs) } }; }
