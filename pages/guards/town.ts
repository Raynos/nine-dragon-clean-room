// What stands on the ten grey streets for the guards' page: where guards come from, a crowd on three of the streets, and two small rooms
// on each of those, one whose people like him and one whose people do not. No renderer.
import type { Vec } from '../../src/core/hook';
import type { Built } from '../../src/page/ground';

export const STREETS = [4, 5, 6] as const, level = (n: number): number => 60 + n * 8;
export const POSTS: readonly Vec[] = Array.from({ length: 10 }, (_, i) => [[-14, -29], [14, -29], [-14, 29], [14, 29]].map(([x, z]) => ({ x, y: level(i), z }))).flat();
export const BEAT: readonly Vec[] = [[-20, 13], [20, 13], [20, -13], [-20, -13]].map(([x, z]) => ({ x, y: level(5), z }));
export interface Inn { id: string; likes: boolean; x: number; z: number; y: number; door: Vec }
const WIDE = 3.6, DEEP = 3.2, GAP = 1.2, HIGH = 2.6, THICK = 0.2;
export const INNS: readonly Inn[] = STREETS.flatMap((n) => [{ likes: true, x: 14, z: 14.2 }, { likes: false, x: -14, z: 14.2 }].map((r) => ({ ...r, id: `${r.likes ? 'friend' : 'stranger'} ${n}`, y: level(n), door: { x: r.x, y: level(n), z: r.z - DEEP / 2 - 0.8 } })));
/** the room he stands in */
export const innAt = (p: Vec): Inn | null => INNS.find((r) => Math.abs(p.x - r.x) < WIDE / 2 && Math.abs(p.z - r.z) < DEEP / 2 && p.y > r.y - 0.5 && p.y < r.y + 2) ?? null;
/** each room's walls: [x, y, z, half, half, half] */
const walls = (r: Inn): number[][] => {
  const h = HIGH / 2, side = (WIDE - GAP) / 4, front = r.z - DEEP / 2;
  return [[r.x - WIDE / 2, r.y + h, r.z, THICK / 2, h, DEEP / 2], [r.x + WIDE / 2, r.y + h, r.z, THICK / 2, h, DEEP / 2], [r.x, r.y + h, r.z + DEEP / 2, WIDE / 2, h, THICK / 2], [r.x - WIDE / 2 + side, r.y + h, front, side, h, THICK / 2], [r.x + WIDE / 2 - side, r.y + h, front, side, h, THICK / 2], [r.x, r.y + HIGH + 0.1, r.z, WIDE / 2 + 0.1, 0.1, DEEP / 2 + 0.1]];
};
export const WALLS = INNS.flatMap(walls);
export function withRooms(b: Built): Built { return { ...b, geo: { ...b.geo, solids: [...b.geo.solids, ...WALLS.map(([x, y, z, hx, hy, hz]) => ({ x, y, z, hx, hy, hz, tone: 'wall' as const }))] } }; }
/** (the routes were felt without these rooms: their walls are shut in them) */
export function shutWalls(nav: { close(min: Vec, max: Vec, by?: string): number }): void { for (const [x, y, z, hx, hy, hz] of WALLS) if (hy > 1) nav.close({ x: x - hx - 0.3, y: y - hy - 0.4, z: z - hz - 0.3 }, { x: x + hx + 0.3, y: y - hy + 0.4, z: z + hz + 0.3 }, 'rooms'); }
/** who stands about in the street, near its middle: three knots of seven */
export const KNOTS: readonly Vec[] = STREETS.map((n, i) => ({ x: [-3, 4, -2][i], y: level(n), z: [14, -13, -14][i] }));
export const PEOPLE: readonly { at: Vec; facing: number; seed: number }[] = KNOTS.flatMap((k, i) => Array.from({ length: 8 }, (_, j) => { const a = j * 0.785 + i, r = 1.35 + (j % 3) * 0.45; return { at: { x: k.x + Math.cos(a) * r, y: k.y, z: k.z + Math.sin(a) * r }, facing: Math.atan2(-Math.cos(a), -Math.sin(a)), seed: 700 + i * 31 + j * 7 }; }));
