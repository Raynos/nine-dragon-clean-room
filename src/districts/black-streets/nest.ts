// The hidden climb of the black streets. Two streets over the wooden deck, in a bay of the third that nobody else gets to, somebody has made himself a home since: boards nailed up to both
// sides, a bed, birds, a lamp that shows from below if one looks up. He comes by his line from the deck, 14 m, past the second street's edge, and goes by a leap back down on the deck.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import type { Hook } from '../../zone/hooks';
import { ROWS } from './climb';
import { EDGE, FLOOR, FRONT, PIER, PROUD, city, spot, turnOf } from './where';

/** the arch it comes after; how much higher than the first street; its sides along the street, and where the gap in its front ends */
const N = 10, WEST = PIER - 0.05, EAST = 5.4, GAP = 3.75, DEEP = -3.9; export const NEST = ROWS[0];
const at = (x: number, z: number, up = 0): V3 => city(N, x, z, NEST + up);
/** where he takes hold from, and the iron over the gap */
export const DECK = city(N, 2.8, 3.4), SIGN = { at: city(N, 0.75, FRONT + PROUD + 0.05, 4.3), turn: turnOf(N) } as const, IRON = at(2.8, 1.1, 1.35), HOOK: Hook = { id: 'nest', at: IRON, turn: turnOf(N) + 180, floor: FLOOR + NEST, in: 2.1 };
export const LOOK = spot(N, 4.55, 0.25, 0, NEST + 0.05), PRIZE = spot(N, 2.8, -2.3, 180, NEST + 0.05);
/** he may be here too: the bay, up to the street above it */
export const HERE = { min: { x: -57, y: 31, z: 126 }, max: { x: -47, y: 39, z: 134 } } as const;

/** what closes it: from, to, how high the boards go, and how high it holds. To the front only a rail, beside the gap */
const SIDES = [[at(EAST, EDGE - 0.06), at(EAST, DEEP), 2.9], [at(WEST, FRONT), at(WEST, EDGE - 0.06), 2.9], [at(GAP, EDGE - 0.06), at(EAST, EDGE - 0.06), 1]] as const, HOLDS = 6.7;
const WOOD: Paint = { scan: 'wood-planks', tint: [1.35, 1.1, 0.85], wet: 0.3, grime: 0.8 }, POST: Paint = { scan: 'wood-dark', tint: [0.9, 0.75, 0.6], wet: 0.3, grime: 0.8 };
export function nest(s: Shape): void {
  let k = 0; for (const [a, b, high] of SIDES) {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]), turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 180 / Math.PI, n = Math.max(1, Math.round(long / 1.6));
    s.at(a, turn, () => {
      for (let i = 0; i <= n; i++) s.box([long * i / n - 0.045, 0, -0.045], [long * i / n + 0.045, high + 0.12 + (i % 2) * 0.09, 0.045], POST, { bevel: 0.006 });
      // (doors, shutters and shelves: no two boards alike, and a finger between them through which his light falls)
      for (let y = high > 2 ? 0.05 : 0.36; y < high - 0.1; k++) { const h = 0.16 + (k * 7 % 5) * 0.035, lean = ((k * 3 % 5) - 2) * 0.012, dim = 1 - (k * 5 % 4) * 0.13, over = (k % 3) * 0.05; s.box([-over, y + lean, 0.045], [long + 0.05, y + lean + h, 0.07], { ...WOOD, tint: [1.35 * dim, 1.1 * dim, 0.85 * dim] }, { bevel: 0.005 }); y += h + (high > 2 ? 0.03 : 0.16); }
    });
  }
}
interface Yawed { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
/** the three sides, and over the house front behind it, whose top he could run up to; and the bed */
export function nestSolids(): Yawed[] {
  const wall = (a: V3, b: V3, from: number, to: number): Yawed => ({ x: (a[0] + b[0]) / 2, y: a[1] + (from + to) / 2, z: (a[2] + b[2]) / 2, hx: Math.hypot(b[0] - a[0], b[2] - a[2]) / 2 + 0.05, hy: (to - from) / 2, hz: 0.06, yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) }), bed = at(4.35, -3.25);
  return [...SIDES.map(([a, b]) => wall(a, b, 0, HOLDS)), wall(at(WEST, DEEP), at(EAST, DEEP), 3.6, HOLDS), { x: bed[0], y: bed[1] + 0.2, z: bed[2], hx: 0.95, hy: 0.2, hz: 0.38, yaw: turnOf(N) * Math.PI / 180 }];
}
