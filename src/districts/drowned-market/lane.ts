// The way to the Drum on the gorge's floor, 175 m: from the foot of the stairs in the north through a yard between shut houses, along the Drum's
// wall, and through the gap to the wall stair (climb.ts). Plain and dark, every door shut. What leads him on is the light at the next corner:
// the eel seller's cart with its tank, and the fish on the Drum. The houses are the city's own (lane.json, made by tools/zone/drum.py) and
// solid already; here they are clothed. Everything in the hall's metres: hall x = 140 - city z, hall z = city x - 120.
import { hash2 } from '../../core/rng';
import { COLD, WARM, pipes } from '../../look/parts/parts';
import type { Paint, V3 } from '../../look/parts/shape';
import type { Set4 } from '../../look/hall/build';
import { P } from '../../look/hall/paints';
import { bars, blocks, post } from './climb';
import lane_ from './lane.json';
import { round } from './where';

/** the gorge's floor; the paving lies 1.5 cm over it, and just under the climb's own */
const GROUND = -0.2, TOP = GROUND + 0.015;
/** the outer wall's middle, m from the hall's; and the way itself, x and z */
const SKIN = 46.72, WAY: readonly (readonly [number, number])[] = [[94, 8], [69, 8], [65, 13], [64.5, 29], [56, 30], [39, 30], [19, 44], [-2, 48], [-20, 48], [-23, 61], [-41, 61], [-41, 68]];
/** the city's x 188: from there on the paving is the bank's, at the foot of the stairwell */
const END = 68;
/** the city's z 48: north of it lies the ground of the stair up to Red Door, whose gate stands aslant from hall x 93.8, z 5.6 to 97.1, 9.4. One slab fills the corner up to it */
const NORTH = 92;
const toWay = (x: number, z: number): number => Math.min(...WAY.slice(1).map(([bx, bz], i) => { const [ax, az] = WAY[i]!, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); }));
const WET: Paint = { ...P.wetPaving, wet: 1, grime: 0.9 }, DIRT: Paint = { scan: 'concrete-dark', tint: [0.44, 0.42, 0.38], grime: 1, wet: 0.75 };

/** Slabs where people walk, trodden concrete beside them, in squares of 4 m: none under the Drum, none in the cliff. Under every row of them a metre of floor, a finger
 *  lower than the city's own ground, so that no step changes: that ground has holes, and he sank through the paving at seven places */
function ground({ shape, solids }: Set4): void {
  for (let x = -52; x < NORTH; x += 4) for (let z = -16, from = NaN; z <= 80; z += 4) {
    const laid = z < 80 && slab(x, z); if (laid && Number.isNaN(from)) from = z; else if (!laid && !Number.isNaN(from)) { solids.push({ tone: 'floor', x: x + 2, y: GROUND - 0.51, z: (from + z) / 2, hx: 2, hy: 0.5, hz: (z - from) / 2 }); from = NaN; }
  }
  shape.quad([NORTH, TOP, 3.5], [NORTH, TOP, 11.5], [98.9, TOP, 11.5], [NORTH, TOP, 3.51], WET, { normal: [0, 1, 0] });
  function slab(x: number, z: number): boolean {
    const cx = x + 2, cz = z + 2; if (Math.hypot(cx, cz) < 44 || cz > 26 + (98 - cx) * 0.8 || z >= END) return false;
    const by = toWay(cx, cz) + (hash2(x + 900, z) - 0.5) * 2; if (by > 30) return false;
    shape.box([x, TOP - 0.05, z], [x + 4, TOP, z + 4], by < 4.4 ? WET : DIRT, { skip: 'xXyzZ' }); return true;
  }
}
/** lamps along the way, 12 m apart, each on the side of the houses and its arm over the slabs */
function lamps(s: Set4): void {
  let left = 6; for (const [i, [bx, bz]] of WAY.entries()) {
    if (!i) continue; const [ax, az] = WAY[i - 1]!, long = Math.hypot(bx - ax, bz - az), deg = Math.atan2(bx - ax, bz - az) * 180 / Math.PI;
    for (; left < long; left += 12) { const t = left / long, k = Math.round(ax + left), side = Math.hypot(ax, az) < 60 && Math.hypot(bx, bz) < 60 ? 1 : -1, a = (deg + 90 * side) * Math.PI / 180; s.shape.at([ax + (bx - ax) * t + Math.sin(a) * 3.4, TOP, az + (bz - az) * t + Math.cos(a) * 3.4], deg - 90 * side, () => post(s, k % 3 ? WARM : COLD, k % 3 ? 34 : 22, 17)); }
    left -= long;
  }
  // and one over the shut shops of every house by the way, on the side that he passes
  for (const [i, [x, y, z, l, h, w, deg, free]] of (lane_.homes as unknown as [number, number, number, number, number, number, number, number][]).entries()) {
    if (y - h / 2 > 1) continue; const a = deg * Math.PI / 180;
    const sides = ([[0, w / 2, 1], [l / 2, 0, 2], [0, -w / 2, 4], [-l / 2, 0, 8]] as const).map(([u, v, bit], k) => ({ k, bit, x: x + u * Math.cos(a) + v * Math.sin(a), z: z - u * Math.sin(a) + v * Math.cos(a) })).filter((q) => free & q.bit).sort((p, q) => toWay(p.x, p.z) - toWay(q.x, q.z)), best = sides[0]; if (!best || toWay(best.x, best.z) > 18) continue;
    s.shape.at([best.x, TOP + 3, best.z], deg + best.k * 90, () => { s.shape.tube([[0, 0, 0], [0, 0.12, 0.3], [0, 0.02, 0.5]], 0.02, P.iron, 5); s.shape.box([-0.2, -0.05, 0.36], [0.2, 0, 0.66], P.black); s.shape.box([-0.07, -0.15, 0.44], [0.07, -0.05, 0.58], { scan: 'plain', tint: i % 4 ? WARM : COLD, glow: 0.7 }, { bevel: 0.03 }); s.shape.lamp({ at: [0, -0.3, 0.9], colour: i % 4 ? WARM : COLD, power: 26, reach: 13, kind: 'lamp' }); });
  }
}
/** The first colour he sees from the stairs, and what he smells before that: an eel seller's cart at the corner, its tank still lit, himself gone home */
export const CART: readonly [x: number, z: number, deg: number] = [58.5, 25.6, 60];
function cart(s: Set4): void {
  const { shape } = s, [x, z, deg] = CART, glow: Paint = { scan: 'plain', tint: [0.06, 0.62, 0.46], glow: 0.42 }, eel: Paint = { scan: 'plain', tint: [0.015, 0.03, 0.025], wet: 1 };
  shape.at([x, TOP, z], deg, () => {
    shape.box([-1.1, 0.52, -0.5], [1.1, 0.62, 0.5], P.planks, { bevel: 0.02 }); for (const u of [-0.95, 0.95]) for (const v of [-0.4, 0.4]) shape.box([u - 0.04, 0, v - 0.04], [u + 0.04, 0.52, v + 0.04], P.wood);
    for (const v of [-0.56, 0.56]) { const rim: V3[] = Array.from({ length: 15 }, (_, i): V3 => [0.15 + Math.cos(i / 14 * Math.PI * 2) * 0.36, 0.37 + Math.sin(i / 14 * Math.PI * 2) * 0.36, v]); shape.tube(rim, 0.028, P.black, 5); for (const a of [0, 1.05, 2.1]) shape.tube([[0.15 + Math.cos(a) * 0.35, 0.37 + Math.sin(a) * 0.35, v], [0.15 - Math.cos(a) * 0.35, 0.37 - Math.sin(a) * 0.35, v]], 0.012, P.iron, 4); }
    for (const v of [-0.4, 0.4]) shape.tube([[1.05, 0.57, v], [1.9, 0.72, v]], 0.025, P.wood, 6);
    // the tank: a glowing back, dark eels before it, and its steel edges
    shape.box([-0.95, 0.64, -0.38], [0.75, 1.2, 0.36], glow, { bevel: 0.02 });
    for (let k = 0; k < 7; k++) { const y = 0.72 + hash2(k, 71) * 0.38, u = -0.8 + hash2(k, 72) * 0.7; for (const v of [0.375, -0.395]) shape.tube(Array.from({ length: 8 }, (_, i): V3 => [u + i * 0.11, y + Math.sin(i * 1.25 + k * 2) * 0.045, v]), 0.018, eel, 5); }
    for (const y of [0.62, 1.18]) shape.box([-1, y, -0.42], [0.8, y + 0.05, 0.41], P.iron, { skip: 'yY' }); for (const u of [-1, 0.75]) for (const v of [-0.42, 0.37]) shape.box([u, 0.62, v], [u + 0.05, 1.23, v + 0.04], P.iron);
    // two poles and a tin roof, and his scales on a hook
    for (const u of [-1, 0.98]) shape.tube([[u, 0.6, -0.42], [u, 2.15, -0.42]], 0.02, P.iron, 5); shape.box([-1.25, 2.12, -0.6], [1.25, 2.16, 0.75], P.roof); shape.tube([[0.9, 2.12, 0.3], [0.9, 1.62, 0.3]], 0.006, P.iron, 4); shape.box([0.76, 1.58, 0.16], [1.04, 1.62, 0.44], P.iron, { bevel: 0.01 });
    shape.lamp({ at: [-0.1, 1.05, 1.1], colour: [0.07, 0.8, 0.58], power: 34, reach: 13, kind: 'sign' }); shape.lamp({ at: [-0.1, 1.05, -1.1], colour: [0.07, 0.8, 0.58], power: 26, reach: 10, kind: 'sign' });
  });
  const a = deg * Math.PI / 180; s.solids.push({ x, y: TOP + 0.62, z, hx: 1.1, hy: 0.62, hz: 0.5, rot: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }, tone: 'wall' });
}
/** what he has left standing beside it: baskets one in the other, and two crates of ice */
function goods({ shape }: Set4): void {
  const [x, z, deg] = CART, straw: Paint = { scan: 'wood-planks', tint: [0.62, 0.5, 0.32], grime: 0.7, wet: 0.3 }, ice: Paint = { scan: 'plain', tint: [0.42, 0.56, 0.6], wet: 1 };
  shape.at([x, TOP, z], deg, () => {
    for (const [u, v, n] of [[-2, 0.1, 3], [-2.1, -0.75, 1]] as const) for (let k = 0; k < n; k++) { const y = k * 0.17, ring = (h: number, q: number): V3[] => Array.from({ length: 11 }, (_, i): V3 => [u + Math.cos(i / 5 * Math.PI) * q, y + h, v + Math.sin(i / 5 * Math.PI) * q]), low = ring(0.02, 0.24), top = ring(0.36, 0.33); for (let i = 0; i < 10; i++) { shape.quad(low[i + 1]!, low[i]!, top[i]!, top[i + 1]!, straw); shape.quad(low[i]!, low[i + 1]!, top[i + 1]!, top[i]!, straw); } shape.tube(top, 0.022, P.wood, 5); }
    for (const [u, v, turn] of [[1.75, 0.75, 8], [1.85, -0.75, -14]] as const) shape.at([u, 0, v], turn, () => { shape.box([-0.42, 0, -0.3], [0.42, 0.34, 0.3], P.planks, { bevel: 0.015 }); for (let i = 0; i < 9; i++) { const a = -0.34 + (i % 3) * 0.24 + hash2(i, 81) * 0.06, b = -0.22 + Math.floor(i / 3) * 0.16; shape.box([a, 0.3, b], [a + 0.2, 0.37 + hash2(i, 82) * 0.07, b + 0.13], ice, { bevel: 0.02 }); } });
  });
}
export function lane(s: Set4): void { blocks(s, lane_, [GROUND], 8, 500); bars(s, lane_); ground(s); lamps(s); cart(s); goods(s); }

/** A fish of green tubes, 7 m long, on the Drum over the way: seen from the cart, and from the climb */
const FISH = 47, /** the middle of the wall's own piece under it: what lies flat on the wall is square to that */ PANEL = 45;
/** The Drum from outside. The light's own shell stands there and is black: before it a skin of cast concrete with ribs, the marks of old floods, and pipes */
export function outside(s: Set4): void {
  const { shape } = s, wall: Paint = { scan: 'concrete-dark', tint: [0.62, 0.6, 0.56], grime: 1, wet: 0.6 }, low: Paint = { ...wall, tint: [0.3, 0.34, 0.28], wet: 1 };
  for (let k = 0; k < 32; k++) {
    const deg = k * 11.25, [x, z] = round(deg, SKIN);
    shape.at([x, TOP, z], deg, () => {
      // (it ends under the bridge's floor: over that the ring's own bays look out)
      shape.box([-4.72, 0, 0], [4.72, 2.6 + hash2(k, 5) * 0.5, 0.05], low, { skip: 'xXyz' }); shape.box([-4.72, 0, 0], [4.72, 37.4, 0.02], wall, { skip: 'xXyz' });
      shape.box([-4.95, 0, -0.1], [-4.25, 37.4, 0.42], { ...P.cast, tint: [0.6, 0.6, 0.57], grime: 1 }, { bevel: 0.04, skip: 'yz' }); for (const y of [9.4, 18.8, 28.2]) shape.box([-4.3, y, 0], [4.3, y + 0.5, 0.2], P.dark, { skip: 'xXz' });
      if (hash2(k, 6) < 0.6) shape.at([1.5 + hash2(k, 7) * 1.8, 0, 0.06], 0, () => pipes(shape, { from: 0, to: 18.8, count: 3, radius: 0.07 }));
    });
  }
  const [fx, fz] = round(FISH, SKIN + 0.5), hue: Paint = { scan: 'plain', tint: [0.08, 0.95, 0.7], glow: 0.6 };
  under(s); shape.at([fx, 8.4, fz], FISH, () => {
    const bent = (line: readonly (readonly [number, number])[]): void => shape.tube(line.map(([a, b]): V3 => [a, b, 0.12]), 0.055, hue, 6);
    for (const m of [1, -1]) bent([[-3.1, 0], [-2.5, 0.62 * m], [-1.4, 1.1 * m], [0, 1.2 * m], [1.2, 0.8 * m], [2.1, 0.22 * m], [3.4, 1.15 * m]]); bent([[3.4, 1.15], [3, 0], [3.4, -1.15]]); bent([[-1.7, 0.85], [-1.35, 0], [-1.7, -0.85]]); bent(Array.from({ length: 11 }, (_, i) => [-2.35 + Math.cos(i / 5 * Math.PI) * 0.13, 0.2 + Math.sin(i / 5 * Math.PI) * 0.13] as const));
    for (const x of [-0.5, 0.35, 1.1]) bent([[x, 0.45], [x + 0.28, 0], [x, -0.45]]);
    for (const x of [-2, 0, 2]) shape.box([x - 0.05, -1.5, -0.45], [x + 0.05, 1.5, 0.05], P.iron); shape.lamp({ at: [0, -0.4, 2.2], colour: [0.08, 0.95, 0.7], power: 80, reach: 24, kind: 'sign' });
  });
}
/** On the wall under it, from before there was light: the same fish in paint that peels, bills one over the other, and two windows with somebody behind them. And from the
 *  cart to it a line of lanterns over the way, so that he need not ask where the market is */
function under({ shape }: Set4): void {
  const [x, z] = round(PANEL, SKIN + 0.05), old: Paint = { scan: 'plaster-teal', tint: [0.5, 0.72, 0.66], grime: 1, wet: 0.5 }, pale: Paint = { scan: 'plain', tint: [0.36, 0.33, 0.25], wet: 0.4 }, pane: Paint = { scan: 'plain', tint: [1, 0.5, 0.17], glow: 0.26 };
  shape.at([x, TOP, z], PANEL, () => {
    const half = (t: number): number => Math.sin(Math.min(1, t * 1.08) * Math.PI) ** 0.7 * 0.92 + 0.05, n = 14;
    for (let i = 0; i < n; i++) { if (hash2(i, 91) < 0.12) continue; const a = i / n, b = (i + 1) / n, u = -2.9 + a * 4.9, w = -2.9 + b * 4.9; shape.quad([u, 4.6 - half(a), 0.01], [w, 4.6 - half(b), 0.01], [w, 4.6 + half(b), 0.01], [u, 4.6 + half(a), 0.01], old); }
    shape.quad([1.9, 4.5, 0.012], [3.1, 3.6, 0.012], [3.1, 5.6, 0.012], [1.9, 4.7, 0.012], old); shape.box([-2.25, 4.78, 0], [-2, 5.02, 0.02], pale, { skip: 'xXyYz' }); for (const u of [-1.2, -0.3, 0.6]) shape.box([u, 4.1, 0], [u + 0.07, 5.1, 0.018], pale, { skip: 'xXyYz' });
    for (let i = 0; i < 9; i++) { const u = -2.6 + (i % 5) * 1.05 + hash2(i, 92) * 0.4, y = 1.25 + Math.floor(i / 5) * 0.75 + hash2(i, 93) * 0.2; shape.at([u, y, 0.02 + i * 0.001], 0, () => { shape.box([0, 0, 0], [0.5, 0.72, 0.008], i % 3 ? pale : { ...pale, tint: [0.4, 0.13, 0.09] }, { skip: 'xXyYz' }); shape.box([0.07, 0.4, 0.008], [0.43, 0.62, 0.011], P.dark, { skip: 'xXyYz' }); }); }
    for (const u of [-3.6, 3.65]) { shape.box([u - 0.5, 3.1, 0], [u + 0.5, 4.5, 0.09], P.wood, { bevel: 0.02 }); shape.box([u - 0.4, 3.2, 0.08], [u + 0.4, 4.4, 0.1], pane, { skip: 'xXyYz' }); shape.box([u - 0.03, 3.2, 0.1], [u + 0.03, 4.4, 0.13], P.wood); shape.box([u - 0.4, 3.85, 0.1], [u + 0.4, 3.9, 0.13], P.wood); shape.box([u - 0.62, 4.62, 0], [u + 0.62, 4.68, 0.5], P.roof); shape.box([u - 0.55, 2.98, 0], [u + 0.55, 3.06, 0.24], P.stone); }
  });
  const [ex, ez] = round(FISH + 3, SKIN + 0.1), [cx, cz] = CART, ax = cx - 1.2, az = cz + 1.9, at = (t: number): V3 => [ax + (ex - ax) * t, TOP + 4.1 + 2.6 * t - 1.1 * (1 - (2 * t - 1) ** 2), az + (ez - az) * t];
  shape.tube([[ax, TOP, az], [ax, TOP + 4.2, az]], 0.045, P.wood, 7); shape.tube(Array.from({ length: 19 }, (_, i) => at(i / 18)), 0.014, P.black, 4);
  for (let i = 1; i < 10; i++) { const [u, y, v] = at(i / 10), red = i % 3 === 0; shape.tube([[u, y, v], [u, y - 0.12, v]], 0.008, P.black, 4); shape.box([u - 0.15, y - 0.5, v - 0.15], [u + 0.15, y - 0.12, v + 0.15], { scan: 'plain', tint: red ? [1, 0.2, 0.08] : [1, 0.55, 0.2], glow: red ? 0.3 : 0.36 }, { bevel: 0.09 }); shape.box([u - 0.08, y - 0.55, v - 0.08], [u + 0.08, y - 0.5, v + 0.08], P.dark); if (i % 4 === 1) shape.lamp({ at: [u, y - 0.75, v], colour: WARM, power: 20, reach: 9, kind: 'lamp' }); }
}
