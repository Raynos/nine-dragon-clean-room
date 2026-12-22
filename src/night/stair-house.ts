// The stair from the market's halls up to Dragon Gate Square, 24 m in eight flights, for the city: it lies on the city's own steps and landings
// (docs/research/v2-for-real/big/tools/city/startstair.py), which bear him and are not drawn. Open to the gorge in the north. In the hall's metres.
import { dice } from '../look/stand/street';
import type { Lamp, Paint, Shape } from '../look/parts/shape';

const FLIGHTS = 8, RISE = 3, STEPS = 18, FOOT = 17.1, HEAD = 21.43, WEST = 14.62, EAST = 23.95, HALF = 3.24, SIDE = 1.575, WIDE = 2.8;
const STONE: Paint = { scan: 'paving-slabs', tint: [0.6, 0.57, 0.54], wet: 0.7, grime: 0.6 }, RAW: Paint = { scan: 'concrete-stained', tint: [0.95, 0.93, 0.9], wet: 0.5, grime: 0.8 }, TILE: Paint = { scan: 'tile-white', tint: [0.42, 0.66, 0.56], wet: 0.7, grime: 0.6 }, PALE: Paint = { scan: 'tile-worn', tint: [1.1, 1.06, 0.95], wet: 0.6, grime: 0.7 };
const RED: Paint = { scan: 'wood-planks', tint: [0.9, 0.08, 0.05], wet: 0.45, grime: 0.25 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.5, 0.12, 0.08], wet: 0.6, grime: 0.5 }, EDGE: Paint = { scan: 'plain', tint: [0.75, 0.5, 0.08], wet: 0.5 };
const WARM: Lamp['colour'] = [1, 0.66, 0.34], ROSE: Lamp['colour'] = [1, 0.34, 0.2];

/** an iron railing from a to b, its posts upright */
function railing(s: Shape, a: readonly [number, number, number], b: readonly [number, number, number]): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(long / 0.9)), at = (k: number, up: number): [number, number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + up, a[2] + (b[2] - a[2]) * k];
  for (const up of [1.04, 0.55]) s.tube([at(0, up), at(1, up)], up > 1 ? 0.032 : 0.018, IRON, 7); for (let i = 0; i <= n; i++) s.tube([at(i / n, 0), at(i / n, 1.04)], 0.02, IRON, 5);
}
/** two posts and a lintel with two lanterns, at its foot. (The one at its head is the square's, with all that stands on the deck) */
function gate(s: Shape): void {
  for (const z of [-1.95, 1.95]) s.box([WEST + 0.05, 0, z - 0.14], [WEST + 0.33, 3.5, z + 0.14], RED, { bevel: 0.03 });
  s.box([WEST + 0.02, 3.1, -2.5], [WEST + 0.36, 3.4, 2.5], RED, { bevel: 0.03 }); s.box([WEST - 0.06, 3.5, -2.7], [WEST + 0.46, 3.64, 2.7], { scan: 'plain', tint: [0.05, 0.16, 0.12], wet: 0.8 }, { bevel: 0.03 });
  for (const z of [-1.25, 1.25]) { s.tube([[WEST + 0.2, 3.1, z], [WEST + 0.2, 2.95, z]], 0.008, IRON, 4); s.box([WEST + 0.06, 2.55, z - 0.14], [WEST + 0.34, 2.95, z + 0.14], { scan: 'plain', tint: [1, 0.2, 0.07], glow: 0.8 }, { bevel: 0.09 }); s.lamp({ at: [WEST + 0.6, 2.5, z], colour: ROSE, power: 24, reach: 6, kind: 'lamp' }); }
}

export function stairHouse(s: Shape): void {
  const r = dice(77), run = (HEAD - FOOT) / STEPS, w = WIDE / 2, up = RISE / STEPS;
  s.box([WEST, -0.12, -HALF], [FOOT + 1.6, 0.02, HALF], STONE, { bevel: 0.01 });
  for (let k = 0; k < FLIGHTS; k++) {
    const east = k % 2 === 0, y0 = k * RISE, y1 = y0 + RISE, z = east ? -SIDE : SIDE, inner = east ? z + w : z - w, outer = east ? z - w : z + w;
    for (let i = 0; i < STEPS; i++) {
      const x = east ? FOOT + run * i : HEAD - run * (i + 1), y = y0 + up * (i + 1); s.box([x, y - up - 0.16, z - w], [x + run, y, z + w], STONE);
      const nose = east ? x : x + run; s.box([nose - 0.02, y - 0.035, z - w + 0.04], [nose + 0.02, y + 0.004, z + w - 0.04], EDGE);
    }
    for (const q of [inner, outer]) railing(s, [east ? FOOT : HEAD, y0, q], [east ? HEAD : FOOT, y1, q]);
    if (k === FLIGHTS - 1) break; // (its last landing is the square's deck)
    const [x0, x1] = east ? [HEAD, EAST] : [WEST, FOOT]; s.box([x0, y1 - 0.4, -HALF], [x1, y1 - 0.02, HALF], RAW, { bevel: 0.02 }); s.box([x0, y1 - 0.02, -HALF], [x1, y1 + 0.01, HALF], STONE);
    for (const q of [-HALF + 0.05, HALF - 0.05]) railing(s, [x0, y1, q], [x1, y1, q]); if (east) railing(s, [EAST - 0.05, y1, -HALF], [EAST - 0.05, y1, HALF]);
    // under every landing a lamp for the flight below it
    const lx = (x0 + x1) / 2; { s.tube([[lx, y1 - 0.4, 0], [lx, y1 - 0.62, 0]], 0.01, IRON, 4); s.box([lx - 0.16, y1 - 0.74, -0.16], [lx + 0.16, y1 - 0.62, 0.16], { scan: 'plain', tint: [0.03, 0.1, 0.07], wet: 0.8 }, { bevel: 0.04 }); s.box([lx - 0.06, y1 - 0.8, -0.06], [lx + 0.06, y1 - 0.74, 0.06], { scan: 'plain', tint: [1, 0.74, 0.42], glow: 0.9 }); s.lamp({ at: [lx, y1 - 0.95, 0], colour: WARM, power: 40, reach: 9, kind: 'lamp' }); }
  }
  // the hall's wall beside it, storey by storey: tiles to the shoulder, then plaster gone dark, and bills where people wait for breath. Its doorway stays free
  const top = FLIGHTS * RISE; s.at([WEST, 0, 0], 90, () => {
    for (let k = 0; k < FLIGHTS / 2; k++) {
      const y0 = k * RISE * 2, y1 = y0 + RISE * 2, parts: [number, number][] = k ? [[-HALF, HALF]] : [[-HALF, -1.7], [1.7, HALF]]; if (!k) s.box([-1.7, 4.6, 0], [1.7, y1, 0.03], PALE);
      for (const [a, c] of parts) { s.box([a, y0, 0], [c, y0 + 1.5, 0.05], TILE, { bevel: 0.004 }); s.box([a, y0 + 1.5, 0], [c, y1, 0.03], PALE); }
      if (k) for (let i = 0; i < 9; i++) s.bill(Math.floor(r() * 12), [(r() - 0.5) * 4.6, y0 + 1.75 + r() * 0.8, 0.036 + i * 0.0015], 0.34 + r() * 0.24);
    }
    for (const x of [-2.9, 2.75, 2.95]) s.tube([[x, 0, 0.1], [x, top - 0.5, 0.1]], 0.045, { scan: 'metal-flaking', tint: [0.8, 0.74, 0.7], wet: 0.6, grime: 0.8 }, 7);
  });
  gate(s);
}
