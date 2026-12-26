// The show's studio over the hall of Goodnight Bridge, with its round office and the show's name on its roof, and the bridge's three painted gate houses: one sees them from the start square and from all
// over the gorge, so they are in the look that is always there (src/districts/skyline/shapes.ts), and not in the street's own, which goes when he is 130 m away. Until then plain boxes of the city stood in their place.
import { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { p, plain } from '../../look/things/make';
import type { Yawed } from '../../look/street/look';
import { gateHouse } from './gate';
import { GATES, type High } from './high';
import { overHall } from './studio';
import { LATE, REST } from './title';
import { DECK, MID, STUDIO } from './where';

export interface Tall { shape: Shape; solids: Yawed[] }
/** Their shade is that of the boxes; their lamps are the street's own, and burn when that is there */
export function tall(phone: boolean): Tall {
  const b = new Block({ ground: DECK }), s = b.walls, { x0, x1, half, from, roof, office } = STUDIO, gates = Object.values(GATES) as High[], box = (x: number, y0: number, y1: number, hx: number, hz: number, z = MID): Yawed => ({ x, y: (y0 + y1) / 2, z, hx, hy: (y1 - y0) / 2, hz, yaw: 0 });
  if (phone) { lightStudio(s); for (const g of gates) lightGate(s, g); } else { overHall(s); for (const { house, seed, paint } of gates) gateHouse(b, house, seed, paint); }
  s.lamps.length = 0; return { shape: s, solids: [box((x0 + x1) / 2, from, roof, (x1 - x0) / 2 - .3, half - .3), box(office.x, roof, office.top, office.r * .8, office.r * .8), ...gates.map(({ house: h }) => box(h.x, h.ceiling, h.roof, 4.2, 8.6))] };
}
// For a phone: the same outline, colours and lit windows in few triangles. It is always there too, a hand's breadth inside the full one, which the street brings along near by and which then hides it
const IN = .3, WALL: Paint = p('wood-planks', [.62, .43, .3], { grime: .6 }), IRON: Paint = p('metal-flaking', [.5, .24, .14], { grime: .6 }), TILE: Paint = p('roof-tin', [.3, .5, .46], { grime: .6 }), DARK: Paint = p('wood-dark', [.9, .5, .36], { grime: .5 });
const TUBE = plain([1, .5, .14], { glow: .8 }), RED = plain([1, .1, .05], { glow: 1 }), LIT: readonly Paint[] = /* (as warm and as bright as the rooms behind the full one's glass: they were nearly white) */ [plain([1, .5, .17], { glow: .1 }), plain([1, .62, .28], { glow: .075 }), plain([.05, .045, .05]), plain([.85, .34, .12], { glow: .085 })];
/** windows in rows on an upright wall that begins at `at` and faces `turn` */
function lit(s: Shape, at: V3, turn: number, long: number, n: number, rows: readonly (readonly [y: number, high: number])[], seed: number, share = .72): void {
  s.at(at, turn, () => { const w = long / n; rows.forEach(([y, high], r) => { for (let i = 0; i < n; i++) { const x = i * w + w * (1 - share) / 2; s.quad([x, y, .04], [x + w * share, y, .04], [x + w * share, y + high, .04], [x, y + high, .04], LIT[(i * 5 + r * 3 + seed) % 4]!); } }); });
}
function lightStudio(s: Shape): void {
  const { from, roof, office: { x, r, top } } = STUDIO, x0 = STUDIO.x0 + IN, x1 = STUDIO.x1 - IN, z0 = MID - STUDIO.half + IN, z1 = MID + STUDIO.half - IN; s.box([x0, from, z0], [x1, roof - .1, z1], WALL);
  for (const z of [MID - 9.4, MID + 9.4]) for (const y of [from + .12, STUDIO.to - .16]) s.box([-33.9, y - .05, z - .04], [33.9, y + .05, z + .04], TUBE);
  for (const [z, turn, a] of [[z1, 0, x0], [z0, 180, x1]] as const) lit(s, [a, from, z], turn, x1 - x0, 10, [[5.8, 4.4]], turn ? 1 : 0, .22);
  for (let q = 0; q < 5; q++) { const y = roof + q * 4.1, n = 20, at = (i: number, h: number): V3 => [x + Math.sin(i * 2 * Math.PI / n) * (r - IN), h, MID + Math.cos(i * 2 * Math.PI / n) * (r - IN)]; for (let i = 0; i < n; i++) { s.quad(at(i, y), at(i + 1, y), at(i + 1, y + 1.2), at(i, y + 1.2), IRON); s.quad(at(i, y + 1.2), at(i + 1, y + 1.2), at(i + 1, y + 4.1), at(i, y + 4.1), LIT[(i * 7 + q * 3) % 4]!); } }
  s.tube([[x, top + .1, MID], [x, top + .5, MID]], r + .7, TUBE, 20, true); for (let i = 0; i < 20; i++) { const at = (k: number): V3 => [x + Math.sin(k * Math.PI / 10) * r, top + .5, MID + Math.cos(k * Math.PI / 10) * r], tip: V3 = [x, top + 5.2, MID]; s.quad(at(i), at(i + 1), tip, tip, IRON); } s.tube([[x, top + 4, MID], [x, 391, MID]], .13, IRON, 4);
  const H = 7.6, z = MID + STUDIO.half - .6; s.at([-21.4, roof + 1.1, z], 0, () => { for (const [u0, strokes] of [[-8.2, LATE], [.6, REST]] as const) for (const line of strokes) s.tube(line.map(([u, v]): V3 => [u0 + u * H, v * H, .1]), .13, RED, 4); for (const h of [-.2, H + .2]) s.box([-8.7, h - .06, -.2], [8.7, h + .06, -.1], IRON); });
}
function lightGate(s: Shape, { house: { x, half, from, ceiling, over, roof, top }, seed, paint }: High): void {
  const w = 4.5 - IN, z0 = MID - 8.8 + IN, z1 = MID + 8.8 - IN, storeys = Math.max(1, Math.round((roof - over) / 3)), high = (roof - over) / storeys, rows = Array.from({ length: storeys }, (_, i) => [i * high + .9, high * .5] as const);
  for (const k of [-1, 1]) for (const e of [-1, 1]) s.box([x + e * (half + .1) - .2, DECK, MID + k * (from - .12) - .2], [x + e * (half + .1) + .2, ceiling, MID + k * (from - .12) + .2], paint, { skip: 'yY' });
  s.box([x - half - .2, ceiling + .1, MID - 9.3], [x + half + .2, over - .1, MID + 9.3], paint); s.box([x - w, over - .1, z0], [x + w, roof, z1], paint, { skip: 'yY' });
  lit(s, [x + w, over, z1], 90, z1 - z0, 6, rows, seed, .45); lit(s, [x - w, over, z0], -90, z1 - z0, 6, rows, seed + 2, .45); lit(s, [x - w, over, z1], 0, w * 2, 3, rows, seed + 1, .45); lit(s, [x + w, over, z0], 180, w * 2, 3, rows, seed + 3, .45);
  const gable = (y: number, hx: number, hz: number, up: number): void => { for (const k of [-1, 1]) { const a: V3 = [x + k * hx, y, MID + k * hz], b: V3 = [x + k * hx, y, MID - k * hz], c: V3 = [x, y + up, MID - k * hz], d: V3 = [x, y + up, MID + k * hz]; s.quad(a, b, c, d, TILE); s.quad(b, a, d, c, DARK); s.quad([x - k * hx, y, MID + k * (hz - .4)], [x + k * hx, y, MID + k * (hz - .4)], [x, y + up - .1, MID + k * (hz - .4)], [x, y + up - .1, MID + k * (hz - .4)], paint, { normal: [0, 0, k] }); } };
  gable(roof - .05, 5.5, 9.5, 2.05); if (top) { s.box([x - 2.3, roof + .5, MID - 2.8], [x + 2.3, top, MID + 2.8], paint, { skip: 'yY' }); lit(s, [x + 2.3, roof, MID + 2.8], 90, 5.6, 5, [[2.5, 2.1]], 0, .7); lit(s, [x - 2.3, roof, MID - 2.8], -90, 5.6, 5, [[2.5, 2.1]], 0, .7); gable(top - .05, 3.3, 3.8, 1.55); }
}
