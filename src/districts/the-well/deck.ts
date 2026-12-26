// The deck from the south, 29 m long and 8 m wide: how one comes in from the Night Market's stair. A porters' bridge. Loads wait on both sides for a
// free rope, a roof of tin and canvas keeps them dry, and between the posts one already sees the lift's head.
import { hash2 } from '../../core/rng';
import { COLD, WARM, lantern, rail } from '../../look/parts/parts';
import type { Solid } from '../../core/place';
import type { Set4 } from './own';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { shade } from './street';
import { canvas } from '../../look/green/canvas';
import { line as washing } from '../../look/green/washing';

/** its middle line, half its width, from the tower's wall to the building in the south */
export const DECK = { x: 4.9, half: 4, from: 49.9, to: 78.9 } as const;
export function deck(s: Set4): void {
  const { shape } = s, { x, half, from, to } = DECK, tin: Paint = { ...P.roof, tint: [0.56, 0.44, 0.36] }, l = x - half, r = x + half, step = (to - from) / 6;
  s.wet.quad([l, 0.008, to], [r, 0.008, to], [r, 0.008, from], [l, 0.008, from], { ...P.wetPaving, tint: [0.66, 0.64, 0.6] }, { normal: [0, 1, 0] }); for (let k = 0; k < 14; k++) shape.box([x - 1.35, 0.01, from + 0.3 + k * 2.05], [x + 1.35, 0.045, from + 2.2 + k * 2.05], P.planks, { bevel: 0.01 });
  for (const [q, side] of [[l + 0.12, 1], [r - 0.12, -1]] as const) {
    rail(shape, side > 0 ? [[q, 0, from], [q, 0, to]] : [[q, 0, to], [q, 0, from]]); s.solids.push({ x: q, y: 0.6, z: (from + to) / 2, hx: 0.08, hy: 0.6, hz: (to - from) / 2, tone: 'wall' } as Solid);
    for (let k = 0; k <= 6; k++) { const z = from + 0.4 + k * step * 0.97, high = 3.6; shape.box([q - 0.08, 0, z - 0.08], [q + 0.08, high, z + 0.08], P.wood, { bevel: 0.012 }); s.solids.push({ x: q, y: high / 2, z, hx: 0.1, hy: high / 2, hz: 0.1, tone: 'wall' } as Solid); if ((k + (side > 0 ? 0 : 1)) % 2) shape.at([q + side * 0.7, 2.75, z], 0, () => { shape.tube([[-side * 0.65, 0.35, 0], [0, 0.35, 0], [0, 0.05, 0]], 0.02, P.iron, 5); shade(s, k % 3 ? WARM : COLD, 14); }); }
  }
  // the roof, in three pieces that do not quite meet; over the gap in the middle washing, as everywhere
  for (const [a, b, ridge, cloth] of [[from + 0.2, from + 8.6, 0.7, false], [from + 12.4, from + 18.2, 0.35, true], [from + 19, to - 0.4, 0.6, false]] as const) {
    const y = 3.6, n = Math.round((b - a) / 1.45);
    if (cloth) for (const e of [-1, 1]) canvas(s.sails, shape, [[x, y + ridge, a], [x, y + ridge, b], [x + e * (half + 0.45), y, b], [x + e * (half + 0.45), y, a]], { seed: 61 + e, sag: 0.16, bays: 3, drawn: 0.012, tint: [0.44, 0.17, 0.1], fine: 0.5 });
    else for (let k = 0; k < n; k++) { const z0 = a + ((b - a) * k) / n, z1 = a + ((b - a) * (k + 1)) / n, d = (hash2(k, 4) - 0.5) * 0.07, A = (z: number, u: number): V3 => [x + u * (half + 0.45), y + (1 - Math.abs(u)) * ridge + d, z]; for (const [u, v] of [[-1, 0], [0, 1]] as const) { shape.quad(A(z1, u), A(z1, v), A(z0, v), A(z0, u), tin); shape.quad(A(z1, v), A(z1, u), A(z0, u), A(z0, v), { ...tin, wet: 0 }); } }
    for (let z = a + 0.1; z <= b; z += (b - a - 0.2) / 3) { shape.tube([[l + 0.1, y - 0.06, z], [x, y + ridge - 0.08, z], [r - 0.1, y - 0.06, z]], 0.045, P.wood, 6); shape.tube([[l + 0.1, y - 0.1, z], [r - 0.1, y - 0.1, z]], 0.035, P.wood, 6); }
    s.light.push({ x, y: y + ridge / 2, z: (a + b) / 2, hx: half + 0.4, hy: 0.12, hz: (b - a) / 2 });
  }
  washing(s.wash, shape, [l + 0.2, 3.6, from + 10.4], [l + 2 * half - 0.2, 3.6, from + 10.4], { seed: 33, near: 1, smooth: 0.4, only: ['towel', 'shorts', 'vest', 'towel', 'shirt'] });
  for (let k = 0; k < 5; k++) shape.at([x - 2.6 + k * 1.3, 3.18, to - 0.55], 0, () => lantern(shape, { size: 0.24, colour: k % 2 ? [1, 0.42, 0.14] : [1, 0.22, 0.08] }));
}
