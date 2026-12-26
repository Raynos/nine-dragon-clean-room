// One house of The Well: a shop, a door or a shutter at the street, windows over it, a jib with a pulley over the topmost window. Drawn round the
// middle of its front's foot, front to +z; it reaches back to -deep. What the street needs hangs on ropes, so every house has something to pull.
import { hash2 } from '../../core/rng';
import { ROOMS } from '../../look/parts/panes';
import { COLD, TEAL, WARM, awning, balcony, cooler, door, hangSign, lantern, pipes, shop, shutFront, wallWith, window, type Hole } from '../../look/parts/parts';
import type { Shape } from '../../look/parts/shape';
import { chandler } from './chandler';
import { houseFront } from '../../fronts/street-house';
import { P, type Paint } from '../../look/hall/paints';

const FLOOR = 3.5, UP = 3.1;
const WALLS: readonly Paint[] = [P.plaster, P.pink, P.cast, P.teal, P.brick, { ...P.plaster, tint: [0.86, 0.74, 0.55] }, { ...P.cast, tint: [0.95, 0.88, 0.76] }];
export interface House {
  wide: number; high: number; deep: number; seed: number;
  /** at the street: an open shop, with real floor behind its counter if somebody serves there, dinner or rope; a shutter; a door */ below?: 'shop' | 'serves' | 'rope' | 'shut' | 'door' | 'room'; /** a room one walks into: the middle, width and height of its hole; whoever gives the house draws what is behind it */ way?: readonly [mid: number, wide: number, high: number];
  room?: number; word?: string; /** the awning's cloth; none: tin */ cloth?: readonly [number, number, number]; tint?: readonly [number, number, number];
  /** a door on an upper floor, its sill so high: onto the terrace */ upper?: number;
  /** it ends under a floor: no roof */ under?: true;
  /** nothing juts out of it: beside a narrow stair, where the lens has to pass */ flat?: true;
  /** far across the middle: only what is seen from there */ far?: boolean;
}
/** metres of real floor behind the counter of a shop where somebody serves */
export const STAND = 1.7;
/** how wide the open front of a shop is in a house so wide */
export const openOf = (wide: number): number => Math.min(4.6, wide - 1.1);
/** what stands over the edge of the roof and lets a rope down before the front */
export function jib(s: Shape, x: number, y: number, out: number): void {
  s.box([x - 0.06, y, -0.8], [x + 0.06, y + 0.12, out + 0.12], P.wood); s.tube([[x, y, 0.05], [x, y - 0.75, 0.02]], 0.03, P.iron, 5); s.tube([[x, y - 0.7, 0.03], [x, y - 0.02, out * 0.8]], 0.025, P.iron, 5);
  s.tube([[x - 0.05, y - 0.16, out], [x + 0.05, y - 0.16, out]], 0.14, P.iron, 14, true); s.tube([[x, y, out], [x, y - 0.16, out]], 0.02, P.iron, 5);
}
/** Windows in a wall that only the rest of the city sees, from across the gap: a pane each, three of five lit. `x`, `y`: from where to where; stands before the wall, which has no holes */
export function outlook(s: Shape, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], seed: number): void {
  const n = Math.max(1, Math.floor((x1 - x0) / 1.65)), cell = (x1 - x0) / n, rooms = Object.values(ROOMS); for (let y = y0, k = 0; y + 1.3 < y1; y += UP, k++) for (let i = 0; i < n; i++) {
    const r = (q: number): number => hash2(seed + 900 + k * 13 + i, q); if (r(1) < 0.24) continue; const wide = r(2) < 0.3 ? 1.25 : 0.85; s.pane({ at: [x0 + cell * (i + 0.5) - wide / 2 + (r(3) - 0.5) * 0.2, y, 0.02], wide, tall: r(4) < 0.25 ? 0.8 : 1.2, room: rooms[Math.floor(r(5) * 4)]!, lit: r(6) < 0.6 ? 0.55 + r(7) * 0.45 : 0 });
  }
}
export function house(s: Shape, h: House): void {
  const { wide, high, deep, seed, below = 'shut', far = false } = h, r = (k: number): number => hash2(seed + 700, k), w = wide / 2, wall: Paint = h.tint ? { ...WALLS[Math.floor(r(1) * WALLS.length)]!, tint: h.tint } : WALLS[Math.floor(r(1) * WALLS.length)]!;
  if (!fronts.old) houseFront(s, h); else front(s, h, wall);
  body(s, h, wall);
}
/** `old`: the fronts as they were before V3, on the street and on the rings below. The Well switches them off while it is drawn on a computer (shapes.ts); a phone, and whoever else draws with these houses, has them for now */ export const fronts = { old: true };
function front(s: Shape, h: House, wall: Paint): void {
  const { wide, high, seed, below = 'shut', far = false } = h, r = (k: number): number => hash2(seed + 700, k), w = wide / 2;
  const open = below === 'shop' || below === 'serves' || below === 'rope', across = h.way?.[1] ?? (below === 'door' ? 1.05 : openOf(wide)), tall = h.way?.[2] ?? (below === 'door' ? 2.2 : 2.75), mid = h.way?.[0] ?? (below === 'door' ? -w + 1.3 : 0), holes: Hole[] = [[mid - across / 2, 0, mid + across / 2, tall]];
  const storeys = Math.max(0, Math.floor((high - FLOOR + 0.3) / UP)), rows: { hole: Hole; k: number; n: number }[] = [], cells = Math.max(1, Math.round((wide - 0.5) / 2.1)), cell = (wide - 0.5) / cells;
  for (let k = 0; k < storeys; k++) for (let n = 0; n < cells; n++) {
    const x = -w + 0.25 + cell * (n + 0.5), y = FLOOR + k * UP + 0.7, i = k * 7 + n; if (h.upper !== undefined && y < h.upper + 2.3 && y + 1.45 > h.upper && Math.abs(x - 0.4) < cell * 0.75) continue; if (r(i + 10) < (far ? 0.22 : 0.12)) continue;
    const half = Math.min(0.85, cell / 2 - 0.2) * (r(i + 25) < 0.3 ? 0.65 : 1); rows.push({ hole: [x - half, y, x + half, y + 1.45], k, n });
  }
  const more: Hole[] = h.upper === undefined ? [] : [[-0.12, h.upper, 0.93, h.upper + 2.2]];
  if (below === 'door') { const y = 0.95; rows.push({ hole: [0.2, y, Math.min(w - 0.4, 2.2), y + 1.35], k: 0, n: 9 }); }
  wallWith(s, [-w, 0, w, high], [...holes, ...more, ...rows.map((q) => q.hole)], wall, 0.3);
  if (below === 'serves') s.at([0, 0, 0], 0, () => shop(s, { wide: across, high: tall, room: h.room ?? ROOMS.noodleShop, lit: 1, stand: STAND }));
  else if (below === 'rope') chandler(s, { wide: across, high: tall, stand: STAND });
  else if (open) shop(s, { wide: across, high: tall, room: h.room ?? ROOMS.goods, lit: 0.85, tube: !far && r(4) < 0.3 ? TEAL : undefined, stools: !far && r(5) < 0.5 ? 2 : 0 });
  else if (below === 'room') { /* (drawn by the street) */ } else if (below === 'door') s.at([mid, 0, 0], 0, () => door(s, { open: r(6) < 0.6, tint: r(7) < 0.5 ? [0.7, 0.42, 0.3] : undefined })); else shutFront(s, { wide: across, high: tall, tint: r(6) < 0.5 ? [0.42, 0.56, 0.54] : [0.66, 0.5, 0.4] });
  if (h.upper !== undefined) s.at([0.405, h.upper, 0], 0, () => door(s, { open: true }));
  const rooms = Object.values(ROOMS);
  for (const { hole: [x0, y0, x1, y1], k, n } of rows) {
    const i = k * 7 + n, lit = r(i + 40) < 0.55 ? 0.45 + r(i + 50) * 0.55 : 0; window(s, { at: [x0, y0], wide: x1 - x0, tall: y1 - y0, lit, room: rooms[Math.floor(r(i + 60) * 4)]!, cage: !far && !h.flat && r(i + 70) < 0.28, cool: !far && !h.flat && r(i + 80) < 0.22, panes: far ? 2 : undefined });
    if (!h.flat && r(i + 90) < (far ? 0.18 : 0.24)) s.at([(x0 + x1) / 2, y0 - 0.75, 0.01], 0, () => balcony(s, { wide: x1 - x0 + 0.5, out: 0.65, kind: r(i + 95) < 0.5 ? 'cage' : 'rail', plants: 0, seed: seed + i }));
  }
  if (open || (below !== 'room' && r(8) < 0.4)) s.at([0, 3.18, 0.02], 0, () => awning(s, { wide: across + 0.5, out: far ? 1.4 : 1.15, drop: 0.4, tin: !h.cloth, tint: h.cloth }));
  if (h.word) s.at([w - 0.12, 3.7, 0.3], 0, () => hangSign(s, h.word!, { size: 0.85, colour: r(9) < 0.6 ? WARM : TEAL, power: 9 }));
  if (h.under) { pipes(s, { from: 0, to: high, count: 2, radius: 0.05 }); return; } if (far) return;
  // (over an open shop the middle one ends above the awning, or it would stand in the way in)
  pipes(s, { from: open || below === 'room' ? FLOOR + 0.1 : 0, to: high, count: 1, radius: 0.05 }); s.at([-w + 0.16, 0, 0.02], 0, () => pipes(s, { from: 0, to: high, count: 2, radius: 0.045 }));
  if (!open && r(37) < 0.7) s.at([w - 0.5, 2.9, 0.42], 0, () => lantern(s, { size: 0.24, colour: r(38) < 0.6 ? [1, 0.42, 0.14] : COLD }));
}
function body(s: Shape, h: House, wall: Paint): void {
  const { wide, high, deep, seed, far = false } = h, r = (k: number): number => hash2(seed + 700, k), w = wide / 2;
  // its sides and back, and the roof: a low wall, a tank or a hut of tin, a lamp
  const side: Paint = { scan: 'concrete-stained', tint: [0.6, 0.57, 0.52], grime: 0.8, wet: 0.25 };
  for (const x of [-w, w]) s.box([x - 0.06, 0, -deep], [x + 0.06, high, -0.02], side, { skip: 'zZ' }); s.box([-w, 0, -deep - 0.1], [w, high, -deep], side); s.at([0, 0, -deep - 0.1], 180, () => outlook(s, [-w + 0.3, w - 0.3], [far ? 1.1 : FLOOR + 0.7, high], seed));
  if (h.under) return;
  s.box([-w - 0.12, high, -deep - 0.15], [w + 0.12, high + 0.14, 0.18], P.cast); for (const x of [-w, w - 0.12]) s.box([x, high + 0.14, -deep], [x + 0.12, high + 0.7, 0], side); s.box([-w, high + 0.14, 0], [w, high + 0.6, 0.12], wall);
  if (r(30) < 0.6) { const x = (r(31) - 0.5) * (wide - 2.6), z = -deep * 0.55; s.tube([[x, high + 0.5, z], [x, high + 1.75, z]], 0.62, { ...P.iron, tint: [0.62, 0.6, 0.58] }, 14, true); for (const q of [-0.4, 0.4]) s.box([x + q - 0.05, high + 0.1, z - 0.5], [x + q + 0.05, high + 0.5, z + 0.5], P.iron); }
  if (r(32) < 0.45 && wide > 4) { const x = r(33) < 0.5 ? -w + 1.4 : w - 1.4; s.box([x - 1.2, high + 0.14, -deep + 0.3], [x + 1.2, high + 2.3, -deep + 2.5], P.roof); s.box([x - 1.4, high + 2.3, -deep + 0.1], [x + 1.4, high + 2.38, -deep + 2.8], { ...P.roof, tint: [0.5, 0.4, 0.35] }); s.pane({ at: [x - 0.5, high + 0.95, -deep + 2.52], wide: 1, tall: 0.85, room: ROOMS.living, lit: r(34) < 0.6 ? 0.8 : 0 }); }
  if (!far && r(35) < 0.5) s.at([w - 0.7, high + 0.14, -0.9], 0, () => cooler(s));
}
