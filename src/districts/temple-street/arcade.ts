// The candle makers' arcade, north of the hollow on the same ledge: two bays under round arches, four narrow rooms at the back, and the landing of the wall stair.
// In the hollow's own metres (where.ts): s runs on below zero. The city's floors, piers, walls and rooms are solid already; what is new and solid stands in ARCADE_SOLID.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { P, type Paint, type Shape, type V3 } from '../../look/hall/paints';
import { pipes, rail, signBoard, wallWith, window } from '../../look/parts/parts';
import { lantern, votives } from './paper';
import { fringe } from './round';

/** measured in the city (d.tem0): the rooms' fronts, the piers, how high the floor above hangs; the walls between the rooms, and the rooms */
const FRONT = -5.2, PIER = { q: -1.3, hq: 1.085, hs: 1.205 } as const, HIGH = 8.2, WALLS = [-14.2, -17.9, -21.6, -25.2, -28.9] as const, ROOMS = [-16.2, -19.6, -23.5, -26.9] as const, PIERS = [-14.2, -21.6, -28.9] as const;
/** the two of them he can go into (indoors.ts), and the middle of their fronts */ const OPEN = 2; export const INTO = ROOMS.slice(0, OPEN).map((s) => ({ q: FRONT + 0.03, s }));
/** the vat with red wax, and the wheel over it */
export const VAT = { q: -3.95, s: -21.6 } as const;
const STONE: Paint = { scan: 'concrete-cast', tint: [0.72, 0.68, 0.6], grime: 0.7, wet: 0 }, DARK: Paint = { scan: 'concrete-dark', tint: [0.6, 0.56, 0.52], grime: 0.9, wet: 0 }, BAMBOO: Paint = { scan: 'plain', tint: [0.36, 0.23, 0.09], wet: 0.1 }, WAX: Paint = { scan: 'plain', tint: [0.42, 0.018, 0.012], wet: 0.6 }, WICK: Paint = { scan: 'plain', tint: [0.55, 0.48, 0.36], wet: 0 };
const FLAME: Paint = { scan: 'plain', tint: [1, 0.72, 0.3], glow: 1, wet: 0 }, MELT: Paint = { scan: 'plain', tint: [0.75, 0.05, 0.015], glow: 0.35, wet: 1 }, CANDLE = [1, 0.7, 0.36] as const, FRONTS: readonly Paint[] = [{ scan: 'plaster-mossy', tint: [0.86, 0.72, 0.5], grime: 0.7, wet: 0 }, { scan: 'plaster-teal', tint: [0.7, 0.86, 0.82], grime: 0.7, wet: 0 }, { scan: 'plaster-pink', tint: [0.95, 0.62, 0.54], grime: 0.7, wet: 0 }, { scan: 'plaster-mossy', tint: [0.7, 0.74, 0.8], grime: 0.8, wet: 0 }];
const CLOTHS: readonly Paint[] = [[0.42, 0.05, 0.03], [0.05, 0.2, 0.19], [0.46, 0.25, 0.04], [0.3, 0.04, 0.06]].map(([r, g, b]) => ({ scan: 'plain', tint: [r!, g!, b!], wet: 0 }));

/** a pair of candles as they come out of the wax, joined by their wick over a pole at y = 0 */
function pair(s: Shape, long: number): void { for (const z of [-0.035, 0.035]) { s.tube([[0, 0.02, 0], [0, -0.1, z]], 0.004, WICK, 3); s.tube([[0, -0.09, z], [0, -0.13, z], [0, -0.1 - long, z]], 0.019 + long * 0.012, WAX, 6, true); } }
/** Poles across the way with candles drying on them, uneven: some poles full, one half sold */
function drying(s: Shape, at: number, y: number, seed: number): void {
  const r = (k: number): number => hash2(seed + 1900, k), a = FRONT + 0.5, b = PIER.q - PIER.hq - 0.1; s.tube([[a, y, at], [b, y + 0.05, at]], 0.026, BAMBOO, 6, true); for (const q of [a + 0.15, b - 0.15]) s.tube([[q, y, at], [q, HIGH, at]], 0.008, P.black, 4);
  for (let q = a + 0.28, i = 0; q < b - 0.25; q += 0.095 + r(i) * 0.05, i++) if (r(i + 40) < 0.82 && !(r(90) < 0.4 && i > 9 && i < 15)) s.at([q, y + 0.025, at], (r(i + 80) - 0.5) * 24, () => pair(s, 0.3 + r(100) * 0.28 + r(i + 120) * 0.05));
}
/** One room's front, 2.3 m wide, front at z = 0: the shop below, its cloth, somebody's window over it and another over that */
function room(s: Shape, i: number): void {
  const w = 1.18, r = (k: number): number => hash2(i + 1950, k), door = i < OPEN, shut = i === 3 || door; wallWith(s, [-w, 0, w, HIGH], [...(door ? [] : [[-0.95, shut ? 0 : 0.85, 0.95, 2.55] as const]), [-0.6, 3.75, 0.6, 5.15], [-0.5, 6.1, 0.4, 7.2]], FRONTS[i]!, 0.16);
  if (door) { /* its door hangs there with the room behind it: indoors.ts */ } else if (shut) { for (let y = 0.04; y < 2.5; y += 0.115) s.box([-0.95, y, -0.12], [0.95, y + 0.1, -0.06], { ...P.black, tint: [0.3, 0.36, 0.36] }, { skip: 'xX' }); s.at([0.3, 1.35, -0.05], 0, () => signBoard(s, 'tolet', { wide: 0.36, tall: 0.95 })); }
  else {
    s.at([0, 0, -0.02], 0, () => window(s, { at: [-0.95, 0.85], wide: 1.9, tall: 1.7, lit: 0.75, room: 2 + i, panes: 3, sill: false, tint: [0.95, 0.42, 0.28] })); s.box([-1, 0.76, 0], [1, 0.84, 0.5], P.planks, { bevel: 0.015 }); for (const x of [-0.85, 0.85]) s.box([x - 0.04, 0, 0.36], [x + 0.04, 0.76, 0.44], P.wood, { skip: 'yY' });
    // candles for sale, thick and thin, in rows by size; three of them burn
    for (let k = 0; k < 13; k++) { const x = -0.86 + k * 0.143, big = r(k) < 0.3, h = big ? 0.26 + r(k + 20) * 0.2 : 0.12 + r(k + 20) * 0.16, z = 0.14 + r(k + 40) * 0.2, rad = big ? 0.038 : 0.022; s.tube([[x, 0.84, z], [x, 0.84 + h, z]], rad, r(k + 60) < 0.8 ? WAX : { scan: 'plain', tint: [0.6, 0.5, 0.33], wet: 0.3 }, 8, true); if (k % 5 === 1) s.tube([[x, 0.85 + h, z], [x, 0.905 + h, z]], 0.011, FLAME, 5, true); }
  }
  s.at([0, 0, -0.02], 0, () => { window(s, { at: [-0.6, 3.75], wide: 1.2, tall: 1.4, lit: r(1) < 0.7 ? 0.6 : 0.05, room: 4 + i, tint: [0.4, 0.8, 0.75] }); window(s, { at: [-0.5, 6.1], wide: 0.9, tall: 1.1, lit: r(2) < 0.5 ? 0.5 : 0.04, room: 6 + i, cage: i === 1 }); });
  // the cloth over the counter, hanging through in the middle
  const n = 6, at = (k: number, j: number): V3 => { const u = k / n; return [(u * 2 - 1) * 1.12, 3.1 - j * 0.4 - 0.22 * u * (1 - u), 0.03 + j * 0.85]; }; if (!shut) for (let k = 0; k < n; k++) { s.quad(at(k, 1), at(k + 1, 1), at(k + 1, 0), at(k, 0), CLOTHS[i]!); s.quad(at(k + 1, 1), at(k, 1), at(k, 0), at(k + 1, 0), CLOTHS[i]!); } if (!shut) fringe(s, Array.from({ length: n + 1 }, (_, k) => at(k, 1)), 0.18, () => CLOTHS[(i + 2) % 4]!);
  if (i === 1) s.at([i ? -1.02 : 1.02, 4.6, 0.1], 0, () => signBoard(s, 'incense', { wide: 0.42, tall: 1.2 }));
  if (!shut) s.lamp({ at: [0, 1.9, 0.75], colour: CANDLE, power: 9, reach: 5, kind: 'lamp' });
}
/** the vat on its fire, red wax to the brim, and over it the wheel from which candles are let down, pair by pair */
function vat(s: Shape): void {
  s.at([VAT.q, 0.02, VAT.s], 0, () => {
    const rows = [[0, 0.5], [0.34, 0.52], [0.36, 0.4], [0.5, 0.56], [0.95, 0.62], [1, 0.66], [1, 0.58], [0.93, 0.56]] as const, n = 18, at = (i: number, k: number): V3 => { const a = (k / n) * Math.PI * 2; return [Math.cos(a) * rows[i]![1], rows[i]![0], Math.sin(a) * rows[i]![1]]; };
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) s.quad(at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), at(i, k), i < 2 ? DARK : P.iron); for (let k = 0; k < n; k++) s.quad([0, 0.93, 0], at(7, k + 1), at(7, k), [0, 0.93, 0], MELT);
    for (let k = 0; k < 5; k++) { const a = 0.4 + k * 0.32; s.box([Math.cos(a) * 0.5 - 0.05, 0.08, Math.sin(a) * 0.5 - 0.05], [Math.cos(a) * 0.5 + 0.05, 0.2, Math.sin(a) * 0.5 + 0.05], { ...FLAME, tint: [1, 0.3, 0.06], glow: 0.8 }); }
    // the wheel: a hub, eight spokes, a rim of bamboo; it hangs a little crooked
    const y = 2.35, R = 0.82, rim = Array.from({ length: 25 }, (_, k): V3 => { const a = (k / 24) * Math.PI * 2; return [Math.cos(a) * R, y + Math.cos(a) * 0.05, Math.sin(a) * R]; }); s.tube(rim, 0.022, BAMBOO, 6); s.tube([[0, y - 0.1, 0], [0, y + 0.12, 0]], 0.07, P.wood, 8, true); s.tube([[0, y, 0], [0, HIGH, 0]], 0.014, P.iron, 5);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; s.tube([[0, y, 0], [Math.cos(a) * R, y + Math.cos(a) * 0.05, Math.sin(a) * R]], 0.014, BAMBOO, 5); } for (let k = 0; k < 24; k++) if (hash2(1990, k) < 0.85) { const p = rim[k]!; s.at([p[0], p[1] + 0.02, p[2]], -k * 15, () => pair(s, 0.42 + hash2(1991, k) * 0.12)); }
    s.lamp({ at: [0, 1.35, 0], colour: [1, 0.2, 0.07], power: 10, reach: 4.5, kind: 'lamp' });
  });
  // what dripped
  for (let k = 0; k < 16; k++) { const a = hash2(1995, k) * 6.28, d = 0.7 + hash2(1996, k) * 0.7, x = VAT.q + Math.cos(a) * d, z = VAT.s + Math.sin(a) * d, r = 0.02 + hash2(1997, k) * 0.06; s.tube([[x, 0.034, z], [x, 0.04, z]], r, WAX, 8, true); }
}
function floor(s: Shape): void {
  for (let i = 0, z = -29.9; z < -13.4; i++, z += 0.92) for (let q = FRONT + (i % 2) * 0.62 - 0.6, k = 0; q < -0.3; k++, q += 1.24) { const a = Math.max(FRONT, q + 0.012), b = Math.min(-0.22, q + 1.228), v = 0.52 + hash2(i + 77, k) * 0.2; if (b - a > 0.05) s.box([a, 0.004, z + 0.012], [b, 0.022 + hash2(i + 78, k) * 0.01, z + 0.908], { scan: 'paving-granite', tint: [v * 1.12, v, v * 0.84], grime: 0.6, wet: 0.05 }, { bevel: 0.008, skip: 'y' }); }
}
export function arcade(s: Shape): void {
  floor(s); vat(s); for (const [i, z] of ROOMS.entries()) s.at([FRONT + 0.02, 0, z], 90, () => room(s, i));
  for (const [i, z] of WALLS.entries()) s.at([FRONT + 0.03, 0, z], 90, () => { const h = i % 2 ? 0.55 : 0.8; s.box([-h, 0, -0.3], [h, HIGH, 0.03], DARK, { bevel: 0.02, skip: 'yYz' }); s.box([-h - 0.02, 0, 0], [h + 0.02, 0.42, 0.09], STONE, { bevel: 0.03, skip: 'yz' }); if (i % 2) s.at([0, 0, 0.05], 0, () => pipes(s, { from: 0.4, to: HIGH, count: 2, radius: 0.04, paint: P.iron })); });
  for (const [i, z] of PIERS.entries()) { const { q, hq, hs } = PIER; s.box([q - hq - 0.03, 0, z - hs - 0.03], [q + hq + 0.03, HIGH, z + hs + 0.03], DARK, { bevel: 0.03, skip: 'yY' }); s.box([q - hq - 0.08, 0, z - hs - 0.08], [q + hq + 0.08, 0.5, z + hs + 0.08], STONE, { bevel: 0.04, skip: 'y' }); s.box([q - hq - 0.1, 4.3, z - hs - 0.1], [q + hq + 0.1, 4.55, z + hs + 0.1], STONE, { bevel: 0.04 }); s.at([q - hq - 0.05, 0, z], -90, () => votives(s, 40 + i)); }
  for (const [i, [z, y]] of ([[-15.6, 3.7], [-16.7, 4.15], [-18.6, 3.55], [-23.9, 3.9], [-25.4, 3.5], [-26.7, 4.1]] as const).entries()) drying(s, z, y, i);
  // over the candle bench hangs a lantern from the last pole
  s.tube([[-2.6, 3.5, -25.4], [-2.6, 2.95, -25.4]], 0.006, P.black, 3); s.at([-2.6, 2.94, -25.4], 0, () => lantern(s, 0.3)); s.lamp({ at: [-2.6, 2.3, -25.4], colour: CANDLE, power: 10, reach: 4.6, kind: 'lamp' });
  for (const [a, b] of RAILED) rail(s, [[-0.42, 0.05, a], [-0.42, 0.05, b]], { high: 0.95, paint: P.iron, every: 1.25 }); for (const [a, b] of BAYS) s.lamp({ at: [-0.2, 5, (a + b) / 2], colour: [0.3, 0.5, 1], power: 11, reach: 8, kind: 'lamp' });
}
/** open to the shelf between the piers; a rail keeps the crowd out of the workshop, and leaves one way in at each end */
const BAYS = [[-15.45, -20.35], [-22.85, -27.65]] as const, RAILED = [[-18.6, -20.35], [-22.85, -25.4]] as const;
export const ARCADE_SOLID: readonly Solid[] = [
  ...RAILED.map(([a, b]): Solid => ({ x: -0.42, y: 0.5, z: (a + b) / 2, hx: 0.1, hy: 0.6, hz: (a - b) / 2, tone: 'wall' })), { x: VAT.q, y: 0.5, z: VAT.s, hx: 0.5, hy: 0.5, hz: 0.5, tone: 'wall' },
  ...ROOMS.slice(OPEN, 3).map((z): Solid => ({ x: FRONT + 0.27, y: 0.42, z, hx: 0.25, hy: 0.42, hz: 1, tone: 'wall' })),
];
