// Ring 1 of the Drum, 38.8 m over the water: a gallery of 6 m round the inside, homes of 4.2 m between the piers, shops at its floor. In the
// hall's metres (where.ts). Divers, net menders and those who sell what comes up from below live here; the nearer the stairs, the more is open.
import { hash2 } from '../../core/rng';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { ROOMS } from '../../look/parts/panes';
import { COLD, PINK, TEAL, WARM, awning, balcony, cooler, hangSign, lantern, neonSign, pipes, shop, shutFront, wallWith, window, type Hole } from '../../look/parts/parts';
import { ROOFS, SLAB } from './hooks';
import { HEADS, RAIL, railed } from './edges';
import { ENTERED, HOMES, RING, isOpen, round } from './where';

const WIDE = 4.2, FLOOR = 3.6, UP = 3.4;
const WALLS: readonly Paint[] = [P.teal, P.plaster, P.cast, P.brick, { ...P.teal, tint: [0.7, 0.78, 0.74] }];
/** what the shops say: noodles, tea, ice, wine, medicine, pawn */
const WORDS = ['麵', '茶', '冰', '酒', '藥', '押'] as const;

/** One home from the gallery's floor to its top: a shop or a shutter below, windows over it. `stand`: metres of real floor behind its counter, for whoever serves there */
export function home(s: Set4, deg: number, high: number, seed: number, stand?: number): void {
  const { shape } = s, r = (k: number): number => hash2(seed + 300, k), w = WIDE / 2 - 0.06, wall = WALLS[Math.floor(r(1) * WALLS.length)]!, entered = ENTERED.includes(seed), open = seed >= HOMES.length || (!entered && isOpen(seed)), holes: Hole[] = [[-1.55, 0, 1.55, 2.75]], rooms = Object.values(ROOMS);
  const storeys = Math.max(0, Math.floor((high - FLOOR) / UP)); for (let k = 0; k < storeys; k++) { const y = FLOOR + k * UP + 0.75; if (r(k * 9 + 10) < 0.75) holes.push([-1.6, y, -0.2, y + 1.5]); if (r(k * 9 + 11) < 0.75) holes.push([0.35, y, 1.55, y + 1.5]); }
  wallWith(shape, [-w, 0, w, high], /* (its door is hung before the wall: src/zone/rooms/front.ts) */ entered ? holes.slice(1) : holes, wall, stand ? stand + 0.52 : 0.3);
  if (!entered) shape.at([0, 0, 0], 0, () => {
    if (open) shop(shape, { wide: 3.1, high: 2.75, room: [ROOMS.noodleShop, ROOMS.goods, ROOMS.herbs, ROOMS.repairs][Math.floor(r(3) * 4)]!, lit: 0.8, tube: r(4) < 0.4 ? TEAL : undefined, stools: r(5) < 0.4 ? 3 : 0, stand }); else shutFront(shape, { wide: 3.1, high: 2.75, tint: r(6) < 0.5 ? [0.42, 0.56, 0.54] : [0.6, 0.5, 0.42] });
    if (open || r(7) < 0.3) shape.at([0, 3.25, 0.02], 0, () => awning(shape, { wide: 3.7, out: 1.2, drop: 0.4, tin: r(8) < 0.5, tint: r(8) < 0.5 ? undefined : [0.16, 0.36, 0.36] }));
  });
  for (const [i, [x0, y0, x1, y1]] of holes.slice(1).entries()) window(shape, { at: [x0, y0], wide: x1 - x0, tall: y1 - y0, lit: r(i + 40) < 0.45 ? 0.5 + r(i + 50) * 0.5 : 0, room: rooms[Math.floor(r(i + 60) * 4)]!, cage: r(i + 70) < 0.25, cool: r(i + 80) < 0.3 });
  for (let k = 0; k < storeys; k++) if (r(k + 90) < 0.3) shape.at([0, FLOOR + k * UP + 0.1, 0.01], 0, () => balcony(shape, { wide: 3.6, out: 0.8, kind: r(k + 95) < 0.5 ? 'rail' : 'wall', plants: Math.floor(r(k + 97) * 3), seed: seed + k }));
  shape.at([w - 0.1, 0, 0.02], 0, () => pipes(shape, { from: 0, to: high, count: 2, radius: 0.05 }));
  if (open) shape.at([-w - 0.1, 3.5, 0.35], 0, () => hangSign(shape, WORDS[seed % WORDS.length]!, { size: 0.8, colour: seed % 3 ? TEAL : PINK, power: 9 }));
  // (the roof of a low block: its edge, and a tank)
  const slab = high < 15 ? SLAB : 0.12; /* (up to where the city's house ends, on which he stands) */ shape.box([-w, high, -5], [w, high + slab, 0.12], P.cast); if (high < 15 && r(99) < 0.6) shape.tube([[0.6, high + 0.1, -2], [0.6, high + 1.6, -2]], 0.65, P.iron, 14, true); if (r(98) < 0.5) shape.at([-1, high + slab, -1.2], 90, () => cooler(shape));
  // (a lantern on the floor of those he gets up on, by which one sees from the ring that there is something up there)
  if (Object.values(ROOFS).some(([d]) => d === deg)) { const y = high + slab; shape.box([1.05, y, -3.35], [1.31, y + 0.05, -3.09], P.black); shape.box([1.09, y + 0.05, -3.31], [1.27, y + 0.3, -3.13], { scan: 'plain', tint: WARM, glow: 0.8 }, { bevel: 0.03 }); shape.box([1.05, y + 0.3, -3.35], [1.31, y + 0.35, -3.09], P.black); shape.lamp({ at: [1.1, y + 0.55, -2.9], colour: WARM, power: 22, reach: 8, kind: 'lamp' }); }
}
/** nets hung to dry from pier to pier over the gallery, with floats: they close the sight upwards here and there */
function net(s: Set4, deg: number, y: number, seed: number): void {
  const { shape } = s, line = (u: number, t: number): V3 => { const a = deg + u * RING.bay, r = RING.front - 0.2 - t * 4.6, [x, z] = round(a, r); return [x, y - Math.sin(u * Math.PI) * 0.7 - t * (0.4 + hash2(seed, 3)), z]; };
  for (let i = 0; i <= 8; i++) shape.tube([0, 0.25, 0.5, 0.75, 1].map((t) => line(i / 8, t)), 0.01, P.cloth, 4); for (let j = 0; j <= 7; j++) shape.tube([0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map((u) => line(u, j / 7)), 0.01, P.cloth, 4);
  for (let i = 0; i < 7; i++) { const [x, a, z] = line((i + 0.5) / 7, 1); shape.box([x - 0.07, a - 0.12, z - 0.07], [x + 0.07, a + 0.02, z + 0.07], { ...P.wood, tint: [1.3, 0.5, 0.25] }, { bevel: 0.03 }); }
}
/** The bays without a home, 11 m deep. One leads under an arch to the bridge in the east; the other three end at a wall, with a shop at the back */
const THROUGH = -5.6, YARDS = [5.6, 16.9, -95.6] as const;
function bays(s: Set4): void {
  const { shape } = s, { y, front } = RING, lamp = (deg: number, r: number, side: number, colour: typeof WARM): void => {
    const [x, z] = round(deg, r); shape.at([x, y, z], deg + 180, () => { shape.box([side * 1.9 - 0.16, 2.9, -0.16], [side * 1.9 + 0.16, 2.96, 0.16], P.black); shape.box([side * 1.9 - 0.07, 2.76, -0.07], [side * 1.9 + 0.07, 2.9, 0.07], { scan: 'plain', tint: colour, glow: 0.7 }, { bevel: 0.03 }); shape.tube([[side * 1.9, 2.96, 0], [side * 2.7, 3.2, 0]], 0.02, P.iron); shape.lamp({ at: [side * 1.9, 2.66, 0], colour, power: 9, reach: 8, kind: 'lamp' }); });
  };
  for (const [i, deg] of YARDS.entries()) {
    // (The city's own wall stands at 41.4 m. The noodle cook and the trader have room before it, so their fronts are further in, with a counter and piers of their own to run against)
    const served = i < 2, [x, z] = round(deg, served ? 40 : 41.3), half = (deg * Math.PI) / 360, rot = { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }; shape.at([x, y, z], deg + 180, () => home(s, deg, 13.2, 40 + i, served ? 0.7 : undefined));
    if (served) for (const [u, wide, high] of [[0, 1.55, 0.49], [-1.85, 0.3, 2], [1.85, 0.3, 2]] as const) { const [px, pz] = round(deg, 40.2), a = (deg * Math.PI) / 180; s.solids.push({ x: px + Math.cos(a) * u, y: y + high, z: pz - Math.sin(a) * u, hx: wide, hy: high, hz: 0.28, rot, tone: 'wall' }); }
    lamp(deg, 37.5, i ? 1 : -1, WARM); lamp(deg, 33, i ? -1 : 1, i ? TEAL : WARM); net(s, deg - RING.bay / 2, y + 5.2, 60 + i);
  }
  lamp(THROUGH, 33.5, 1, WARM); lamp(THROUGH, 39.5, -1, COLD);
  const [x, z] = round(THROUGH, 41.5); shape.at([x, y, z], THROUGH + 180, () => { shape.at([0, 3.7, 0.16], 0, () => neonSign(shape, '茶', { size: 0.9, colour: TEAL, power: 10 })); for (const side of [-1, 1]) shape.at([side * 2.5, 0, 0.05], 0, () => pipes(shape, { from: 0, to: 9, count: 3, radius: 0.05 })); });
}
/** a quarter of the homes, every fourth one: they are the most work, so look.ts builds them in turns */
export function homes(s: Set4, turn: number): void {
  const { y, front, bay } = RING; for (const [i, [deg, high]] of HOMES.entries()) { if (i % 4 !== turn) continue; const [x, z] = round(deg, front); s.shape.at([x, y, z], deg + 180, () => home(s, deg, high, i)); if (i % 4 === 1) net(s, deg - bay / 2, y + 4.6, i); }
}
/** the ring but for its homes: the bays without one, the piers, the rail at its edge, what is laid on its floor */
export function ring(s: Set4): void {
  const { shape } = s, { y, front, edge, bay } = RING;
  bays(s);
  for (let k = 0; k < 32; k++) {
    const deg = k * bay, r = (n: number): number => hash2(k + 500, n), [px, pz] = round(deg, front - 0.05);
    // a pier's foot: old paint, a lamp under a shade, now and then a paper lantern
    shape.at([px, y, pz], deg + 180, () => { shape.box([-1.17, 0, 0], [1.17, 1.3, 0.035], { ...P.teal, tint: [0.4, 0.56, 0.54] }); if (k % 2) { shape.box([-0.2, 2.72, 0], [0.2, 2.78, 0.42], P.black); shape.box([-0.06, 2.6, 0.18], [0.06, 2.72, 0.3], { scan: 'plain', tint: k % 4 === 1 ? WARM : COLD, glow: 0.7 }, { bevel: 0.03 }); shape.lamp({ at: [0, 2.5, 0.45], colour: k % 4 === 1 ? WARM : COLD, power: 9, reach: 8, kind: 'lamp' }); } else if (r(1) < 0.4) shape.at([0, 2.6, 0.7], 0, () => lantern(shape, { size: 0.24, colour: [1, 0.35, 0.12] })); });
    // crates, baskets of rope and a hand cart along the homes, never on the inner 4 m where he walks
    if (r(2) < 0.6) { const [x, z] = round(deg + 0.6, front - 0.55); shape.at([x, y, z], deg + r(3) * 20 - 10, () => { shape.box([-0.4, 0, -0.3], [0.4, 0.5, 0.3], P.planks, { bevel: 0.02 }); if (r(4) < 0.5) shape.box([-0.3, 0.5, -0.25], [0.34, 0.88, 0.25], P.planks, { bevel: 0.02 }); }); const a = (deg * Math.PI) / 360; s.solids.push({ x, y: y + 0.4, z, hx: 0.42, hy: 0.4, hz: 0.32, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, tone: 'wall' }); }
  }
  // the rail at the edge: the city has none there, and it is 39 m down. Open only where the four stairs begin and end
  const steps = RAIL.steps;
  for (let k = 0; k < steps; k++) {
    const a = (k * 360) / steps, b = ((k + 1) * 360) / steps, mid = (a + b) / 2; if (!railed(mid)) continue;
    const [ax, az] = round(a, RAIL.r), [bx, bz] = round(b, RAIL.r), [x, z] = round(mid, RAIL.r); for (const [h, q] of [[1.08, 0.028], [0.62, 0.016], [0.2, 0.016]] as const) shape.tube([[ax, y + h, az], [bx, y + h, bz]], q, P.iron);
    shape.tube([[ax, y, az], [ax, y + 1.08, az]], 0.024, P.iron); const t = (mid * Math.PI) / 360; s.solids.push({ x, y: y + 0.55, z, hx: 0.82, hy: 0.55, hz: 0.05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, tone: 'wall' });
  }
  // the two stairs up are shut: bars across, boards nailed over them, until ring 2 is dressed
  for (const deg of HEADS.up) {
    const [x, z] = round(deg, RAIL.r), t = (deg * Math.PI) / 360; shape.at([x, y, z], deg, () => {
      for (let k = 0; k <= 14; k++) shape.tube([[-1.96 + k * 0.28, 0, 0], [-1.96 + k * 0.28, 2.5, 0]], k % 7 ? 0.014 : 0.04, P.iron, 5); for (const h of [0.1, 1.25, 2.45]) shape.box([-1.98, h, -0.03], [1.98, h + 0.06, 0.03], P.iron);
      for (const [a, b] of [[0.7, 1.05], [1.6, 1.4]] as const) shape.quad([-1.9, a, 0.05], [1.9, b, 0.05], [1.9, b + 0.22, 0.05], [-1.9, a + 0.22, 0.05], P.planks);
    });
    s.solids.push({ x, y: y + 1.25, z, hx: 1.98, hy: 1.25, hz: 0.06, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, tone: 'wall' });
  }
  // wet boards over the slab, a gutter along the edge
  for (let k = 0; k < 32; k++) { const deg = k * bay + bay / 2, [x, z] = round(deg, (front + edge) / 2); shape.at([x, y, z], deg, () => shape.quad([-3.05, 0.006, 3.05], [3.05, 0.006, 3.05], [2.45, 0.006, -3.05], [-2.45, 0.006, -3.05], P.wetPaving)); const [a, b] = round(deg, edge + 0.35); shape.at([a, y, b], deg, () => shape.box([-2.4, 0.004, -0.12], [2.4, 0.02, 0.12], P.black)); }
}
