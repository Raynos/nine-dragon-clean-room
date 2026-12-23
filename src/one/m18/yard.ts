// Mission 18: what stands in the street before the New Tower, and what one sees over its edge. A yard of pale stone that the company keeps clean: clipped hedges, a railing, a
// gate over the gorge. And round it the city that is neither: houses to the sky, with washing out and lamps on. Two carts sell tea and buns to those who came to wave; at the
// end of the night they are shut, and nobody is there but those who wait.
import type * as THREE from 'three/webgpu';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { LEAF, PLAIN, type P3, type Piece } from '../../look/towers/clothe';
import { float } from '../../look/tsl';
import type { Set4 } from '../../look/hall/build';
import { block, crown, dice, hueOf, sign, town } from '../roof/town';

export const YARD = {
  /** its two side walls, and the railing at the front with a gate in it (m) */ wall: 24.6, edge: 23.8, gate: 2.4, /** the carts: where, half as long, and to which side one buys (rad) */ carts: [[-13, 4.6, 1.5], [13.4, 4.4, 1.5]] as const, /** the hedges in their stone boxes */ hedges: [[-16, 11, 1.1], [16, 12, 1.1], [-20.5, 3, 1.6], [20.5, 3, 1.6], [-20.5, 18.5, 1.9], [20.5, 18.5, 1.9]] as const,
  /** the last picture is taken from here, over low roofs: nothing in its way is higher than that (m) */ lens: [-20, 7.5, 66] as P3, low: 4,
} as const;
const STONE: Paint = { scan: 'paving-granite', tint: [0.7, 0.68, 0.64], wet: 0.5, grime: 0.25 }, PALE: Paint = { scan: 'concrete-plain', tint: [0.62, 0.59, 0.53], wet: 0.2, grime: 0.12 }, BRONZE: Paint = { scan: 'plain', tint: [0.27, 0.19, 0.11], metal: 0.85, wet: 0.45, grime: 0.3 }, JADE: Paint = { scan: 'plain', tint: [0.03, 0.066, 0.056], wet: 0.35, grime: 0.3 };
const WOOD: Paint = { scan: 'wood-planks', tint: [0.62, 0.4, 0.24], wet: 0.2, grime: 0.4 }, RED: Paint = { scan: 'wood-dark', tint: [1.6, 0.42, 0.28], wet: 0.3, grime: 0.3 }, COPPER: Paint = { scan: 'plain', tint: [0.62, 0.29, 0.14], metal: 0.9, wet: 0.65, grime: 0.2 }, BAMBOO: Paint = { scan: 'plain', tint: [0.55, 0.41, 0.2], wet: 0.1, grime: 0.2 }, CLOTH: readonly Paint[] = [{ scan: 'plain', tint: [0.5, 0.07, 0.05], wet: 0.05 }, { scan: 'plain', tint: [0.66, 0.6, 0.48], wet: 0.05 }], SHEET: Paint = { scan: 'plain', tint: [0.13, 0.16, 0.15], wet: 0.35, grime: 0.3 }, CHINA: Paint = { scan: 'plain', tint: [0.7, 0.72, 0.68], wet: 0.8 };

/** a railing along x from `a` to `b`, seen from both sides: a kerb, posts with a cap, thin bars, a broad hand's rest */
function railing(s: Shape, a: number, b: number, z: number): void {
  s.box([a, 0, z - 0.16], [b, 0.22, z + 0.16], STONE, { bevel: 0.02 }); const n = Math.max(1, Math.round((b - a) / 2.3)), w = (b - a) / n; s.box([a, 1.06, z - 0.07], [b, 1.13, z + 0.07], BRONZE, { bevel: 0.015 }); s.box([a, 0.34, z - 0.02], [b, 0.38, z + 0.02], JADE);
  for (let i = 0; i <= n; i++) { const x = a + i * w; s.box([x - 0.06, 0.2, z - 0.06], [x + 0.06, 1.24, z + 0.06], BRONZE, { bevel: 0.012 }); if (i < n) for (let k = 1; k < 13; k++) s.box([x + (k * w) / 13 - 0.012, 0.38, z - 0.012], [x + (k * w) / 13 + 0.012, 1.06, z + 0.012], JADE, { skip: 'yY' }); }
}
/** a cart with two wheels and a roof of cloth. Open: a copper urn, steamers, a row of cups and a lantern. Shut: a tarpaulin down to the counter */
function cart(s: Set4, [x, z, half]: readonly [number, number, number], open: boolean, seed: number): void {
  const { shape } = s, die = dice(seed); s.box(x - half, x + half, 0, 1.15, z - 0.6, z + 0.6, WOOD, { unseen: true });
  shape.at([x, 0, z], (die() - 0.5) * 7, () => {
    shape.box([-half, 0.42, -0.5], [half, 0.98, 0.5], RED, { bevel: 0.015 }); shape.box([-half - 0.06, 0.98, -0.6], [half + 0.06, 1.04, 0.6], WOOD, { bevel: 0.012 }); for (let i = -2; i <= 2; i++) shape.box([i * half * 0.45 - 0.02, 0.46, 0.5], [i * half * 0.45 + 0.02, 0.94, 0.52], WOOD);
    for (const e of [-1, 1]) { const rim: V3[] = Array.from({ length: 21 }, (_, i) => [half * 0.35 + 0.42 * Math.cos((i / 20) * 2 * Math.PI), 0.42 + 0.42 * Math.sin((i / 20) * 2 * Math.PI), e * 0.6]); shape.tube(rim, 0.03, BRONZE, 6); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI; shape.tube([[half * 0.35 - 0.4 * Math.cos(a), 0.42 - 0.4 * Math.sin(a), e * 0.6], [half * 0.35 + 0.4 * Math.cos(a), 0.42 + 0.4 * Math.sin(a), e * 0.6]], 0.016, WOOD, 5); } shape.tube([[-half, 0.72, e * 0.42], [-half - 0.75, 0.84, e * 0.42]], 0.028, WOOD, 8, true); shape.tube([[-half * 0.8, 0, e * 0.42], [-half * 0.8, 0.44, e * 0.42]], 0.03, WOOD, 6); }
    for (const e of [-1, 1]) for (const f of [-1, 1]) shape.tube([[e * (half - 0.06), 1.02, f * 0.5], [e * (half - 0.06), 2.2, f * 0.5]], 0.024, BAMBOO, 7);
    // (the roof: stripes, sagging a little in the middle, with a hem)
    const n = 10, y = (u: number, f: number): number => 2.28 - 0.07 * Math.sin(u * Math.PI) - (f > 0 ? 0.24 : 0); for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, x0 = -half - 0.2 + u0 * (2 * half + 0.4), x1 = -half - 0.2 + u1 * (2 * half + 0.4), by = CLOTH[i % 2]!; shape.quad([x0, y(u0, 1), 0.95], [x1, y(u1, 1), 0.95], [x1, y(u1, 0), -0.6], [x0, y(u0, 0), -0.6], by); shape.quad([x1, y(u1, 1) - 0.01, 0.95], [x0, y(u0, 1) - 0.01, 0.95], [x0, y(u0, 0) - 0.01, -0.6], [x1, y(u1, 0) - 0.01, -0.6], by); for (const f of [1, -1]) shape.quad([f > 0 ? x0 : x1, y(u0, 1) - 0.2, 0.952 * 1], [f > 0 ? x1 : x0, y(u1, 1) - 0.2, 0.952], [f > 0 ? x1 : x0, y(u1, 1), 0.952], [f > 0 ? x0 : x1, y(u0, 1), 0.952], by); }
    if (!open) { shape.box([-half - 0.02, 1.0, -0.56], [half + 0.02, 1.52, 0.56], SHEET, { bevel: 0.14 }); for (const e of [-0.5, 0.5]) shape.tube([[e * half, 0.9, 0.6], [e * half, 1.56, 0.5], [e * half, 1.56, -0.5], [e * half, 0.9, -0.6]], 0.012, BAMBOO, 5); return; }
    shape.tube([[-half * 0.62, 1.04, -0.1], [-half * 0.62, 1.52, -0.1]], 0.19, COPPER, 18, true); shape.tube([[-half * 0.62, 1.52, -0.1], [-half * 0.62, 1.58, -0.1]], 0.12, COPPER, 14, true); shape.tube([[-half * 0.62, 1.16, 0.08], [-half * 0.62, 1.16, 0.2], [-half * 0.62, 1.1, 0.22]], 0.018, COPPER, 8, true);
    for (const [u, w, k] of [[0.02, -0.16, 4], [0.36, -0.12, 3]] as const) for (let i = 0; i < k; i++) { const y0 = 1.04 + i * 0.13; shape.tube([[u * half * 1.4, y0, w], [u * half * 1.4, y0 + 0.115, w]], 0.21, BAMBOO, 18, true); shape.tube([[u * half * 1.4, y0 + 0.1, w], [u * half * 1.4, y0 + 0.125, w]], 0.222, WOOD, 18, true); }
    for (let i = 0; i < 6; i++) shape.tube([[-0.5 * half + i * 0.16, 1.04, 0.36], [-0.5 * half + i * 0.16, 1.105, 0.36]], 0.036, CHINA, 10, true);
    shape.tube([[half * 0.55, 2.16, 0.62], [half * 0.55, 1.98, 0.62]], 0.006, JADE, 4);
  });
  if (open) s.lamp([x + half * 0.55, 1.86, z + 0.62], [1, 0.58, 0.3], 12, 6.5);
}
/** clipped green in a box of stone: what is drawn by the town's own painter comes back as pieces */
function hedge(s: Set4, [x, z, half]: readonly [number, number, number], die: () => number): Piece[] {
  s.box(x - half, x + half, 0, 1.15, z - 0.6, z + 0.6, STONE, { unseen: true }); s.shape.box([x - half, 0, z - 0.6], [x + half, 0.62, z + 0.6], STONE, { bevel: 0.03 }); s.shape.box([x - half - 0.04, 0.62, z - 0.64], [x + half + 0.04, 0.7, z + 0.64], PALE, { bevel: 0.02 });
  const all: Piece[] = [], green = (): P3 => { const k = 0.8 + 0.5 * die(); return [0.1 * k, 0.21 * k, 0.09 * k]; }; for (let u = -half + 0.35; u <= half - 0.3; u += 0.42) for (const w of [-0.27, 0.27]) all.push({ x: x + u, y: 0.98 + 0.08 * die(), z: z + w, hx: 0.36, hy: 0.4 + 0.06 * die(), hz: 0.36, yaw: die() * 6, round: true, kind: LEAF, hue: green() });
  // (and a small tree in the long ones)
  if (half > 1.4) { all.push({ x, y: 1.75, z, hx: 0.07, hy: 0.85, hz: 0.07, kind: PLAIN, hue: [0.16, 0.1, 0.06] }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.55 * Math.sqrt(die()); all.push({ x: x + Math.cos(a) * r, y: 2.75 + (die() - 0.4) * 0.9, z: z + Math.sin(a) * r, hx: 0.55 + 0.2 * die(), hy: 0.42 + 0.15 * die(), hz: 0.55 + 0.2 * die(), yaw: a, round: true, kind: LEAF, hue: green() }); } }
  return all;
}
/** what is round it: a wall to each side, the railing with its gate, and a bridge that goes off over the gorge */
export function edges(s: Set4, night: boolean): void {
  const { shape } = s, { wall: W, edge: E, gate: G } = YARD; for (const e of [-1, 1]) { s.box(Math.min(e * W, e * (W + 0.8)), Math.max(e * W, e * (W + 0.8)), 0, 3.1, -14, E + 0.4, PALE, { bevel: 0.03 }); s.box(Math.min(e * W, e * (W + 0.8)), Math.max(e * W, e * (W + 0.8)), 3.1, 8, -14, E + 0.4, PALE, { unseen: true }); shape.box([Math.min(e * (W - 0.1), e * (W + 0.9)), 3.1, -14], [Math.max(e * (W - 0.1), e * (W + 0.9)), 3.24, E + 0.5], BRONZE, { bevel: 0.02 });
    for (let z = -6; z < E; z += 5.2) shape.box([Math.min(e * (W - 0.12), e * W), 0, z - 0.3], [Math.max(e * (W - 0.12), e * W), 3.1, z + 0.3], PALE, { bevel: 0.02 });
    railing(shape, e < 0 ? -W : G + 0.5, e < 0 ? -G - 0.5 : W, E); s.box(Math.min(e * G, e * (G + 1)), Math.max(e * G, e * (G + 1)), 0, 4.3, E - 0.5, E + 0.5, PALE, { bevel: 0.04 }); shape.box([Math.min(e * (G - 0.12), e * (G + 1.12)), 4.3, E - 0.62], [Math.max(e * (G - 0.12), e * (G + 1.12)), 4.46, E + 0.62], BRONZE, { bevel: 0.03 }); s.lamp([e * (G + 0.5), 3.3, E - 0.62], [1, 0.74, 0.46], night ? 12 : 20, 9);
    // (its leaves stand open, out over the bridge)
    shape.at([e * G, 0, E + 0.4], e * -84, () => { for (let i = 0; i <= 8; i++) shape.box([-e * (i * 0.28) - 0.018, 0.1, -0.018], [-e * (i * 0.28) + 0.018, 3.2, 0.018], JADE, { skip: 'yY' }); for (const y of [0.16, 1.5, 3.1]) shape.box([Math.min(0, -e * 2.26), y, -0.03], [Math.max(0, -e * 2.26), y + 0.07, 0.03], BRONZE); }); shape.at([e * (G + 0.1), 0, E + 0.5], -90, () => railing(shape, 0, 16, 0)); }
  s.box(-W, W, 0, 8, E - 0.15, E + 0.15, PALE, { unseen: true }); shape.box([-G - 0.3, -0.7, E + 0.4], [G + 0.3, 0, E + 17], STONE);
}
/** The things in the yard; and the city beyond it, as something ready to be drawn */
export function furnished(s: Set4, night: boolean, clock: number): THREE.Object3D[] {
  YARD.carts.forEach((c, i) => { cart(s, c, !night, 31 + i * 8); }); const die = dice(47), extra: Piece[] = YARD.hedges.flatMap((h) => hedge(s, h, die)), houses: Piece[] = [], add = (x: number, z: number, hx: number, hz: number, top: number): void => { const b = block(x - hx, x + hx, -36, top, z - hz, z + hz, hueOf(die)); b.yaw = (die() - 0.5) * 0.24; houses.push(b); if (top > 14 && die() < 0.35) extra.push(...sign(b, Math.abs(x) > 30 && z < 34 ? 'x' : 'z', Math.abs(x) > 30 && z < 34 ? (x > 0 ? -1 : 1) : -1, die)); if (Math.hypot(x, z) > 70) extra.push(...crown(b, die)); };
  // to both sides, behind the walls: the nearest look over them, and none of them stands in the tower
  for (const e of [-1, 1]) for (let k = 0; k < 4; k++) for (let z = -62 + 9 * die(); z < 64;) { const hz = 4 + 3 * die(), hx = 4.5 + 2 * die(), mid = z + hz, d = Math.abs(mid + 36), tower = d < 46 ? Math.sqrt(46 * 46 - d * d) : 0; z += 2 * hz + 0.5 + 2.4 * die(); add(e * (Math.max(32, tower + 3) + hx + k * 16), mid, hx, hz, 9 + 9 * k + 15 * die() * die()); }
  // and over the gorge: low roofs first, and the high ones behind them
  for (let k = 0; k < 6; k++) for (let x = -66 + 8 * die(); x < 66;) { const hx = 4 + 3 * die(), hz = 4.5 + 2 * die(), mid = x + hx, z = 47 + k * 15, way = k < 2 && mid > -50 && mid < 26; x += 2 * hx + 0.5 + 2.4 * die(); if (k < 2 && Math.abs(mid) < hx + 4) continue; if (Math.hypot(mid - YARD.lens[0], z - YARD.lens[2]) < 15) continue; add(mid, z, hx, hz, way ? YARD.low - 7 * die() : k < 2 ? 8 + 10 * die() : 12 + 6 * k + 16 * die() * die()); }
  extra.push(block(-140, 140, -40, -36, 26, 150, [0.28, 0.27, 0.26], PLAIN)); return town(houses, { line: [[0, 1.7, 16], [0, 1.7, 2], [-10, 1.7, 7], [10, 1.7, 7], [0, 1.7, 21], ...(night ? [YARD.lens] : [])], seed: 'the street round the tower', clock, near: 60, reach: 150, clear: 6, lit: float(night ? 0.8 : 1.05), power: float(night ? 0.55 : 0.9), sky: night ? 2.2 : 1 }, extra);
}
