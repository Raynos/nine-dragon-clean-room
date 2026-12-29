// What makes the market's great floor (floor.ts) a place where something goes on: the round stage with its painted top and the lantern pole in the middle, the
// opera under the great sign, and between the lanes the islands of rugs, tables, heaps and carts. Where all of it stands: life.ts.
import type { Solid } from '../core/place';
import type { Ask, Block, PartName } from '../look/kit/block';
import type { Paint, Shape, V3 } from '../look/parts/shape';
import { turned } from '../look/things/make';
import { BENCHES, CARTS, HEAPS, MIDDLE, OPERA, PLAYERS, ROUND, RUGS, TABLES } from './life';
import { CORD, GOLD, paper, RAW, RED, rgb, solid, TILE, WOOD, X, Z, type RGB } from './parts';

const flat = (r: number, g: number, b: number, glow = 0): Paint => ({ scan: 'plain', tint: [r, g, b], wet: 0.12, ...(glow && { glow }) }), WARM: RGB = [1, 0.66, 0.34], ROSE: RGB = [1, 0.2, 0.06], SUN: RGB = [1, 0.5, 0.08];
const LACQUER: Paint = { scan: 'wood-planks', tint: [0.72, 0.1, 0.06], wet: 0.85, grime: 0.35 }, CREAM = flat(0.74, 0.6, 0.4), BRASS = flat(0.86, 0.5, 0.13), BLOOD = flat(0.36, 0.035, 0.03), BOARDS: Paint = { scan: 'wood-planks', tint: [0.62, 0.42, 0.28], wet: 0.5, grime: 0.5 };
/** each rug: its ground, its field */ const WOVEN = [[flat(0.46, 0.05, 0.035), flat(0.24, 0.02, 0.03)], [flat(0.05, 0.13, 0.28), flat(0.025, 0.06, 0.16)], [flat(0.05, 0.2, 0.13), flat(0.02, 0.1, 0.075)]] as const;

/** a cloth in folds, seen from both sides: from x0 to x1, from y0 up to y1, at z */
function folds(s: Shape, x0: number, x1: number, y0: number, y1: number, z: number, tint: RGB, much = 0.07): void {
  const n = Math.max(8, Math.round(Math.abs(x1 - x0) * 9)), at = (i: number, y: number): V3 => [x0 + (x1 - x0) * i / n, y, z + Math.sin(i * 1.9) * much];
  for (let i = 0; i < n; i++) { const k = i % 2 ? 0.72 : 1, p = flat(tint[0] * k, tint[1] * k, tint[2] * k); s.quad(at(i, y0), at(i + 1, y0), at(i + 1, y1), at(i, y1), p); s.quad(at(i + 1, y0), at(i, y0), at(i, y1), at(i + 1, y1), p); }
}
/** lying on the ground: a square cloth, its border and its field */
function rug(s: Shape, [x, z, hx, hz, tint]: (typeof RUGS)[number]): void {
  const [ground, field] = WOVEN[tint], lay = (a: number, y: number, p: Paint): void => s.quad([X(x - hx + a), y, Z(z + hz - a)], [X(x + hx - a), y, Z(z + hz - a)], [X(x + hx - a), y, Z(z - hz + a)], [X(x - hx + a), y, Z(z - hz + a)], p);
  lay(0, 0.022, ground); lay(0.16, 0.03, BRASS); lay(0.22, 0.038, ground); lay(0.46, 0.046, field);
  for (let i = 0; i < 3; i++) { const cx = X(x + (hx > hz ? (i - 1) * hx * 0.55 : 0)), cz = Z(z + (hx > hz ? 0 : (i - 1) * hz * 0.55)), r = Math.min(hx, hz) * 0.3; s.quad([cx, 0.054, cz - r], [cx - r, 0.054, cz], [cx, 0.054, cz + r], [cx + r, 0.054, cz], i === 1 ? BRASS : CREAM); }
}
/** The round stage: lacquered boards with a wheel of gold on them, the great drum, and the pole with its lanterns, from which strings go out to all sides */
function middle(b: Block, feet: Solid[]): void {
  // The Gate catch is 5.55 m over these boards. Its frame and the loaded cords both
  // move above the eight spokes. The middle tier retains the brighter warm lamp.
  const s = b.walls, mx = X(MIDDLE.x), mz = Z(MIDDLE.z), HIGH = 5.27, EYE = 4.92, { r, high } = ROUND, top = high + 0.006;
  turned(s, [mx, 0, mz], [[r, 0], [r, 0.1], [r - 0.04, 0.1], [r - 0.04, 0.36], [r, 0.36], [r, high], [r - 0.14, high], [r - 0.42, high], [r - 0.5, high], [0.62, high], [0.5, high], [0, high]], RAW, 40, { paints: [GOLD, GOLD, RED, GOLD, GOLD, GOLD, LACQUER, BRASS, LACQUER, BRASS, BLOOD] });
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), at = (far: number, side: number): V3 => [mx + d * far + c * side, top, mz + c * far - d * side], long = i % 2 ? 1.55 : 1.92; s.quad(at(0.72, 0), at(1.2, -0.17), at(long, 0), at(1.2, 0.17), i % 2 ? CREAM : BRASS); }
  s.tube([[mx, 0.4, mz], [mx, HIGH, mz]], 0.09, RED, 10);
  for (const [hx, hz] of [[2.5, 0.9], [1.8, 1.8], [0.9, 2.5]] as const) feet.push(solid(MIDDLE.x - hx, MIDDLE.x + hx, 0, high, MIDDLE.z - hz, MIDDLE.z + hz, 'floor')); feet.push(solid(MIDDLE.x - 0.12, MIDDLE.x + 0.12, 0.4, 3, MIDDLE.z - 0.12, MIDDLE.z + 0.12));
  // the drum on its trestle, and what the two others sit on and play
  const dz = mz + 0.78; for (const e of [-0.3, 0.3]) s.box([mx + e - 0.035, high, dz - 0.3], [mx + e + 0.035, high + 0.42, dz + 0.3], WOOD); turned(s, [mx, high + 0.36, dz], [[0.36, 0], [0.45, 0.22], [0.45, 0.36], [0.37, 0.56], [0.35, 0.57], [0, 0.57]], LACQUER, 18, { paints: [LACQUER, LACQUER, LACQUER, BRASS, CREAM] }); feet.push(solid(MIDDLE.x - 0.42, MIDDLE.x + 0.42, high, high + 0.95, MIDDLE.z + 0.36, MIDDLE.z + 1.2));
  for (const { x, z, face } of PLAYERS.slice(1)) { const px = X(x), pz = Z(z), fx = Math.sin(face), fz = Math.cos(face); turned(s, [px, high, pz], [[0.17, 0], [0.13, 0.42], [0.19, 0.43], [0.19, 0.46], [0, 0.46]], RED, 10); const lap: V3 = [px + fx * 0.36, high + 0.62, pz + fz * 0.36]; turned(s, lap, [[0.075, 0], [0.085, 0.07], [0.07, 0.15], [0, 0.15]], WOOD, 8); s.tube([[lap[0], lap[1] + 0.1, lap[2]], [lap[0] - fx * 0.05, lap[1] + 0.86, lap[2] - fz * 0.05]], 0.014, WOOD, 5); }
  for (const [y, n, out, wide, power] of [[2.9, 6, 1.25, 0.7, 120], [3.72, 5, 1, 0.62, 170], [4.52, 4, 0.7, 0.54, 170]] as const) {
    const up = y + wide + 0.14; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + y, c = i + 1 === n ? y : (i + 1) / n * Math.PI * 2 + y, x = mx + Math.cos(a) * out, z = mz + Math.sin(a) * out; s.tube([[mx, up, mz], [x, up, z]], 0.02, WOOD, 5); s.tube([[x, up, z], [mx + Math.cos(c) * out, up, mz + Math.sin(c) * out]], 0.02, RED, 5); s.tube([[x, up, z], [x, y + wide * 0.88, z]], 0.008, CORD, 3); paper(s, [x, y, z], wide, i % 3 ? ROSE : SUN); }
    s.lamp({ at: [mx, y + 0.3, mz], colour: power === 170 ? rgb(WARM) : [1, 0.42, 0.2], power, reach: 13, kind: 'lamp' });
  }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, far = i % 2 ? 12.4 : 9, cx = Math.cos(a) * far, cz = Math.sin(a) * far; b.draw('lanterns', [mx, HIGH - 0.04, mz], 0, { seed: 61 + i, open: true, to: [cx, EYE - HIGH + 0.04, cz] });
    if (i % 2) { s.tube([[mx + cx, 0, mz + cz], [mx + cx, EYE + .08, mz + cz]], 0.06, RED, 8); feet.push(solid(MIDDLE.x + cx - 0.1, MIDDLE.x + cx + 0.1, 0, 3, MIDDLE.z + cz - 0.1, MIDDLE.z + cz + 0.1)); }
  }
}
/** The opera under the great sign, where a dark tunnel's mouth was: boards at breast height, red cloth to both sides, and behind them a moon over painted mountains */
function opera(b: Block, feet: Solid[]): void {
  const s = b.walls, { x0, x1, z0, z1, high } = OPERA, half = (x1 - x0) / 2, mid = (x0 + x1) / 2, deep = z1 - z0; feet.push(solid(x0, x1, 0, high, z0, z1, 'floor'), solid(x0, x1, high, 6.4, z1 - 0.14, z1 + 0.1));
  // (seen from the hall: x to the right hand of who looks at it, z towards him, 0 at the painted wall)
  s.at([X(mid), 0, Z(z1 - 0.12)], 180, () => {
    const front = deep - 0.12; s.box([-half, 0, 0], [half, high - 0.05, front - 0.04], RED, { skip: 'yYZ' }); s.box([-half, high - 0.06, 0], [half, high, front + 0.05], BOARDS, { skip: 'z' });
    for (let i = 0; i < 6; i++) { const w = 2 * half / 6, l = -half + i * w; s.box([l + 0.04, 0.06, front - 0.08], [l + w - 0.04, high - 0.1, front - 0.03], GOLD, { skip: 'z' }); s.box([l + 0.11, 0.13, front - 0.06], [l + w - 0.11, high - 0.17, front - 0.015], LACQUER, { skip: 'z' }); }
    const sky = (y0: number, y1: number, p: Paint): void => s.quad([-half, y0, 0.01], [half, y0, 0.01], [half, y1, 0.01], [-half, y1, 0.01], p); sky(high, 2.1, flat(0.5, 0.2, 0.13, 0.05)); sky(2.1, 3.1, flat(0.34, 0.12, 0.17, 0.045)); sky(3.1, 4.3, flat(0.12, 0.08, 0.2, 0.04)); sky(4.3, 6.5, flat(0.035, 0.05, 0.15, 0.03));
    const moon = 24, my = 3.7, mx = 1.1; for (const [r, z, p] of [[1.02, 0.02, flat(0.8, 0.42, 0.12, 0.06)], [0.9, 0.03, flat(1, 0.78, 0.42, 0.16)]] as const) for (let i = 0; i < moon; i += 2) { const at = (k: number): V3 => { const a = k / moon * Math.PI * 2; return [mx + Math.cos(a) * r, my + Math.sin(a) * r, z]; }; s.quad([mx, my, z], at(i), at(i + 1), at(i + 2), p); }
    for (const [z, base, tint, tops] of [[0.05, 1.5, flat(0.1, 0.2, 0.24, 0.02), [2.4, 3.4, 2.5, 2.9, 3.9, 2.7, 2.2, 3.1, 2.3]], [0.09, 1.1, flat(0.035, 0.11, 0.13, 0.012), [1.9, 2.3, 1.7, 2.7, 2, 1.6, 2.2, 2.9, 2]]] as const) for (let i = 0; i < 8; i++) { const l = -half + i * half / 4, r = l + half / 4; s.quad([l, high, z], [r, high, z], [r, tops[i + 1]!, z], [l, tops[i]!, z], tint); void base; }
    for (const e of [-1, 1]) { folds(s, e * half, e * (half - 1.15), high, 5.7, front - 0.35, [0.5, 0.035, 0.03]); folds(s, e * half, e * (half - 0.6), high, 5.7, front - 1.5, [0.36, 0.025, 0.03]); s.box([e > 0 ? half - 1.2 : -half, 2.1, front - 0.45], [e > 0 ? half : -half + 1.2, 2.24, front - 0.22], BRASS); }
    folds(s, -half, half, 5, 6.5, front - 0.2, [0.55, 0.04, 0.03], 0.05); s.box([-half, 4.92, front - 0.27], [half, 5.04, front - 0.1], BRASS); s.box([-half, 6.4, 0], [half, 6.55, front], BLOOD);
    for (const x of [-2.7, 0, 2.7]) { s.box([x - 0.13, high, front - 0.18], [x + 0.13, high + 0.14, front - 0.02], BRASS); s.lamp({ at: [x, high + 0.7, front - 0.5], colour: rgb(WARM), power: 85, reach: 7.5, kind: 'lamp' }); }
  });
  b.draw('lanterns', [X(x0 + 0.2), 6.3, Z(z0 - 0.15)], 0, { seed: 83, open: true, to: [x1 - x0 - 0.4, 0, 0] }); for (const x of [x0 - 0.55, x1 + 0.55]) { s.tube([[X(x), 6.6, Z(145.2)], [X(x), 5.15, Z(145.2)]], 0.012, CORD, 4); paper(s, [X(x), 4.2, Z(145.2)], 1.05, ROSE); }
  // two steps up at its side, and the benches before it
  for (const [y, z] of [[0.32, 144.1], [0.64, 144.4]] as const) { s.box([X(x1 - 1.1), 0, Z(z)], [X(x1 - 0.1), y, Z(z0)], BOARDS, { skip: 'yz' }); feet.push(solid(x1 - 1.1, x1 - 0.1, 0, y, z, z0, 'floor')); }
  for (const [a, c, z] of BENCHES) { s.box([X(a), 0.41, Z(z - 0.17)], [X(c), 0.46, Z(z + 0.17)], BOARDS, { bevel: 0.01 }); for (const x of [a + 0.25, c - 0.25]) s.box([X(x) - 0.04, 0, Z(z - 0.14)], [X(x) + 0.04, 0.41, Z(z + 0.14)], WOOD, { skip: 'yY' }); feet.push(solid(a, c, 0, 0.46, z - 0.17, z + 0.17)); }
}

/** Draws all of it into `b`, and gives back what stops him */
export function stages(b: Block): Solid[] {
  const s = b.walls, feet: Solid[] = [], put = (part: PartName, x: number, z: number, turn = 0, o: Partial<Ask> = {}, y = 0): void => b.draw(part, [X(x), y, Z(z)], turn, { seed: Math.round(Math.abs(x * 31 + z * 57)) + 1, ...o });
  middle(b, feet); opera(b, feet); for (const r of RUGS) rug(s, r);
  for (const [i, [x, z, y = 0]] of TABLES.entries()) s.at([0, y, 0], 0, () => {
    turned(s, [X(x), 0, Z(z)], [[0.26, 0], [0.06, 0.05], [0.05, 0.7], [0.56, 0.72], [0.56, 0.76], [0, 0.76]], WOOD, 16); feet.push(solid(x - 0.42, x + 0.42, y, y + 0.76, z - 0.42, z + 0.42));
    // a pot of tea and what they eat; a steamer on every third
    turned(s, [X(x) + 0.04, 0.76, Z(z) - 0.05], [[0.07, 0], [0.11, 0.07], [0.06, 0.15], [0, 0.17]], i % 2 ? TILE : GOLD, 8); for (let k = 0; k < 3; k++) { const a = k * 2.1 + i; turned(s, [X(x) + Math.cos(a) * 0.34, 0.76, Z(z) + Math.sin(a) * 0.34], [[0.045, 0], [0.085, 0.05], [0.07, 0.045], [0, 0.03]], CREAM, 7); } if (i % 3 === 0) turned(s, [X(x) - 0.2, 0.76, Z(z) + 0.16], [[0.15, 0], [0.15, 0.2], [0, 0.23]], flat(0.6, 0.36, 0.14), 10);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + x; turned(s, [X(x) + Math.cos(a) * 0.92, 0, Z(z) + Math.sin(a) * 0.92], [[0.17, 0], [0.13, 0.42], [0.19, 0.43], [0.19, 0.46], [0, 0.46]], k % 2 ? RED : TILE, 8); }
  });
  for (const [part, x, z, turn] of HEAPS) { put(part, x, z, turn); if (part === 'crates') feet.push(solid(x - 0.32, x + 0.32, 0, 1.1, z - 0.32, z + 0.32)); }
  for (const [x, z, turn] of CARTS) { put('cart', x, z, turn); feet.push(solid(x - 0.6, x + 0.6, 0, 1.2, z - 0.6, z + 0.6)); }
  return feet;
}
