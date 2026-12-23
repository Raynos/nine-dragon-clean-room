// What stands about on her street: dice and tiles on low tables before the houses, stools, and by every table and door somebody's packed bag. Out of the art sets.
import type * as THREE from 'three/webgpu';
import { openGames, type GamesName } from '../../look/catalogue/games';
import { openRiverside } from '../../look/catalogue/riverside';
import { Green } from '../../look/green/green';
import { HER, HERS, ROAD, ROW, on } from './where';

/** the tables' middles: along, across, and what is played on them */
export const TABLES: readonly (readonly [l: number, w: number, plays: 'dice' | 'tiles' | 'chess'])[] = [[4.3, 0.9, 'dice'], [0.6, 1.2, 'tiles'], [-4.1, 1.1, 'chess']];
/** four stools to a table, degrees round it */
export const SEATS = [0, 90, 180, 270] as const, AWAY = 0.86;
export const seat = (t: number, k: number): readonly [x: number, z: number, facing: number] => { const [l, w] = TABLES[t]!, [x, z] = on(l, w), a = ((SEATS[k]! + 20 + t * 17) * Math.PI) / 180; return [x + Math.sin(a) * AWAY, z + Math.cos(a) * AWAY, a + Math.PI]; };
const BAGS = [[6.2, ROW - 0.8, 150], [2.55, ROW - 0.75, 170], [-2.2, ROW - 0.8, 140], [-6.2, ROW - 0.85, 175], [HER[0] + 0.9, HERS + 1, -10], [HER[1] - 0.8, HERS + 1.05, -40]] as const;
export async function stands(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return []; const [games, river] = await Promise.all([openGames(), openRiverside()]), g = new Green(), bags = new Green();
  for (const [t, [l, w, plays]] of TABLES.entries()) {
    const [x, z] = on(l, w), put = (name: GamesName, dx: number, y: number, dz: number, turn = 0): void => g.at([x + dx, ROAD + 0.03 + y, z + dz], turn, () => games.put(g, name, { near: 2, dirt: 0.3 })); put('dice-table', 0, 0, 0, 20 + t * 17);
    if (plays === 'dice') { put('dice-bowl', 0.02, 0.765, 0.03); put('dice-lid', 0.27, 0.765, 0.12); put('die', 0, 0.79, 0.02, 30); put('die', 0.05, 0.79, 0.05, 70); put('coins-heap', -0.26, 0.765, -0.14, 40); put('coins-pile', 0.2, 0.765, -0.28, 10); put('coins-few', -0.2, 0.765, 0.3, 80); }
    else if (plays === 'tiles') { put('mahjong', 0, 0.765, 0, 37); put('coins-pile', 0.42, 0.765, 0.02); } else { put('xiangqi-board', 0, 0.765, 0, 54); put('coins-few', 0.33, 0.765, -0.2); put('cards', -0.34, 0.765, 0.22, 25); }
    for (let k = 0; k < 4; k++) { const [a, b, turn] = seat(t, k); g.at([a, ROAD + 0.03, b], (turn * 180) / Math.PI, () => games.put(g, 'low-stool', { near: 2, dirt: 0.4 })); }
  }
  for (const [i, [l, w, turn]] of BAGS.entries()) { const [x, z] = on(l, w); bags.at([x, ROAD + 0.03, z], turn, () => river.put(bags, i % 3 === 1 ? 'packed-bundle' : 'packed-bags', { near: 2, dirt: 0.3 })); }
  return [games.mesh(g), river.mesh(bags)];
}
