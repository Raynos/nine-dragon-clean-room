// The way to the Drum on the gorge's floor, 175 m: from the foot of the stairs in the north through a yard between shut houses, along the Drum's
// wall, and through the gap to the wall stair (climb.ts). Plain and dark, every door shut. What leads him on is the light at the next corner:
// the eel seller's cart with its tank, and the fish on the Drum. The houses are the city's own (lane.json, made by tools/zone/drum.py) and
// solid already; here they are clothed. Everything in the hall's metres: hall x = 140 - city z, hall z = city x - 120.
import { hash2 } from '../../core/rng';
import { COLD, WARM, pipes } from '../../look/parts/parts';
import type { Paint, V3 } from '../../look/parts/shape';
import type { Set4 } from '../../one/m4/build';
import { P } from '../../one/m4/paints';
import { bars, blocks, post } from './climb';
import lane_ from './lane.json';
import { round } from './where';

/** the gorge's floor; the paving lies 1.5 cm over it, and just under the climb's own */
const GROUND = -0.2, TOP = GROUND + 0.015;
/** the outer wall's middle, m from the hall's; and the way itself, x and z */
const SKIN = 46.72, WAY: readonly (readonly [number, number])[] = [[94, 8], [69, 8], [65, 13], [64.5, 29], [56, 30], [39, 30], [19, 44], [-2, 48], [-20, 48], [-23, 61], [-41, 61], [-41, 68]];
/** the city's x 188: from there on the paving is the bank's, at the foot of the stairwell */
const END = 68;
const toWay = (x: number, z: number): number => Math.min(...WAY.slice(1).map(([bx, bz], i) => { const [ax, az] = WAY[i]!, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); }));
const WET: Paint = { ...P.wetPaving, wet: 1, grime: 0.9 }, DIRT: Paint = { scan: 'concrete-dark', tint: [0.44, 0.42, 0.38], grime: 1, wet: 0.75 };

/** Slabs where people walk, trodden concrete beside them, in squares of 4 m: none under the Drum, none in the cliff. Under every row of them a metre of floor, a finger
 *  lower than the city's own ground, so that no step changes: that ground has holes, and he sank through the paving at seven places */
function ground({ shape, solids }: Set4): void {
  for (let x = -52; x < 104; x += 4) for (let z = -16, from = NaN; z <= 80; z += 4) {
    const laid = z < 80 && slab(x, z); if (laid && Number.isNaN(from)) from = z; else if (!laid && !Number.isNaN(from)) { solids.push({ tone: 'floor', x: x + 2, y: GROUND - 0.51, z: (from + z) / 2, hx: 2, hy: 0.5, hz: (z - from) / 2 }); from = NaN; }
  }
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
    for (; left < long; left += 12) { const t = left / long, k = Math.round(ax + left), side = Math.hypot(ax, az) < 60 && Math.hypot(bx, bz) < 60 ? 1 : -1, a = (deg + 90 * side) * Math.PI / 180; s.shape.at([ax + (bx - ax) * t + Math.sin(a) * 3.4, TOP, az + (bz - az) * t + Math.cos(a) * 3.4], deg - 90 * side, () => post(s, k % 3 ? WARM : COLD, 34, 17)); }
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
export function lane(s: Set4): void { blocks(s, lane_, [GROUND], 8, 500); bars(s, lane_); ground(s); lamps(s); cart(s); }

/** A fish of green tubes, 7 m long, on the Drum over the way: seen from the cart, and from the climb */
const FISH = 47;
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
  shape.at([fx, 8.4, fz], FISH, () => {
    const bent = (line: readonly (readonly [number, number])[]): void => shape.tube(line.map(([a, b]): V3 => [a, b, 0.12]), 0.055, hue, 6);
    for (const m of [1, -1]) bent([[-3.1, 0], [-2.5, 0.62 * m], [-1.4, 1.1 * m], [0, 1.2 * m], [1.2, 0.8 * m], [2.1, 0.22 * m], [3.4, 1.15 * m]]); bent([[3.4, 1.15], [3, 0], [3.4, -1.15]]); bent([[-1.7, 0.85], [-1.35, 0], [-1.7, -0.85]]); bent(Array.from({ length: 11 }, (_, i) => [-2.35 + Math.cos(i / 5 * Math.PI) * 0.13, 0.2 + Math.sin(i / 5 * Math.PI) * 0.13] as const));
    for (const x of [-0.5, 0.35, 1.1]) bent([[x, 0.45], [x + 0.28, 0], [x, -0.45]]);
    for (const x of [-2, 0, 2]) shape.box([x - 0.05, -1.5, -0.45], [x + 0.05, 1.5, 0.05], P.iron); shape.lamp({ at: [0, -0.4, 2.2], colour: [0.08, 0.95, 0.7], power: 80, reach: 24, kind: 'sign' });
  });
}
