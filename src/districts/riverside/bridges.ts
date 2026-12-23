// The two old bridges over the river, drawn anew over the city's plain ones, which stay as they are to stand on: the northern has a roof and leads to the
// pumps, the southern is bare and leads to the landing on the far bank (crossing.ts). The city's end in the air on both banks, so the steps up to them are ours.
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import { arch, coveredBridge, lantern, rail } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { P } from '../../look/hall/paints';
import { OPEN } from './crossing';
import { STREET } from './where';

const DECK = 67.8, ROOFED = { x: -47.2, z: -112, long: 19.5 } as const, BARE = { x: -50, z: -82, long: 19 } as const;
/** the flight: from the bridge's end down to the quay, west along it */
const FLIGHT = { from: ROOFED.x - ROOFED.long / 2, n: 22, run: 0.3, half: 1.35 } as const, RISE = (DECK - STREET) / FLIGHT.n;
const STONE: Paint = { scan: 'concrete-stained', tint: [0.7, 0.66, 0.58], grime: 0.9, wet: 0.6 }, WET: Paint = { scan: 'concrete-stained', tint: [0.34, 0.38, 0.28], grime: 1, wet: 0.9 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.42, 0.4, 0.38], grime: 0.8, wet: 0.5 };
/** boxes of the city's plain ones, for the card */
export const PLAIN = [ROOFED, BARE].map(({ x, z, long }) => ({ min: { x: x - long / 2 - 0.2, y: 63, z: z - 2.3 }, max: { x: x + long / 2 + 0.2, y: 71.7, z: z + 2.3 } }));

/** paper lanterns from bank to bank before the roofed bridge's arch, and their light in the water */
const CORD = { z: ROOFED.z + 2.35, half: 7.2, y: 67.1 } as const;
export const UNDER = [-0.667, -0.222, 0.667].map((k, i) => ({ at: [ROOFED.x + k * CORD.half, CORD.y - 0.7, CORD.z] as const, hue: i === 1 ? [1, 0.2, 0.32] as const : [1, 0.55, 0.2] as const }));
export function bridges(s: Shape): void {
  lanterns(s, [ROOFED.x - CORD.half, CORD.y, CORD.z], [ROOFED.x + CORD.half, CORD.y, CORD.z], { seed: 2, count: 9 });
  for (const { x, z } of [ROOFED, BARE]) s.at([x, 62.2, z], 0, () => { arch(s, { span: 15.8, rise: 4.3, deep: 3.4, over: 0.72, foot: 1, paint: STONE }); for (const k of [-1, 1]) s.box([k * 8.4 - 0.62, -2.2, -1.95], [k * 8.4 + 0.62, 1.7, 1.95], WET, { bevel: 0.08, skip: 'y' }); });
  s.at([ROOFED.x, DECK - 0.02, ROOFED.z], 0, () => { coveredBridge(s, { long: ROOFED.long, wide: 2.75, high: 3.3, lit: 0.7, seed: 23 }); s.box([-ROOFED.long / 2, -0.12, -1.4], [ROOFED.long / 2, 0.03, 1.4], P.planks, { skip: 'xXzZ' }); });
  for (const x of [-7, 0, 7]) s.at([ROOFED.x + x, DECK + 2.6, ROOFED.z], 0, () => lantern(s, { size: 0.2, colour: [1, 0.6, 0.31] }));
  // the southern one: paving and a parapet, open to the south at both ends, where the steps go down
  s.at([BARE.x, DECK, BARE.z], 0, () => {
    const l = BARE.long / 2; s.box([-l, -0.42, -1.98], [l, 0.03, 1.98], STONE, { bevel: 0.03, top: P.paving }); for (const k of [-1, 1]) { const [a, b] = k < 0 ? [-l, l] : [OPEN[0][1] - BARE.x, OPEN[1][0] - BARE.x], post = (x: number): void => s.box([x - 0.2, 0.03, k * 1.82 - 0.2], [x + 0.2, 1.05, k * 1.82 + 0.2], STONE, { bevel: 0.05, skip: 'y' }); s.box([a, 0.03, k * 1.82 - 0.14], [b, 0.82, k * 1.82 + 0.14], STONE, { bevel: 0.03, skip: 'y' }); for (let i = 0; i <= 8; i++) post(a + ((b - a) * i) / 8); }
  });
  const { from, n, run, half } = FLIGHT; for (let i = 0; i < n; i++) s.box([from - (i + 1) * run, STREET - 0.05, ROOFED.z - half], [from - i * run + 0.03, DECK - (i + 1) * RISE + (i === n - 1 ? 0.03 : 0), ROOFED.z + half], STONE, { bevel: 0.02, skip: 'yX' });
  for (const k of [-1, 1]) rail(s, [[from - 0.02, DECK, ROOFED.z + k * (half - 0.08)], [from - n * run, STREET + 0.03, ROOFED.z + k * (half - 0.08)]] as V3[], { high: 1, paint: IRON });
}
/** the steps, for his feet and for the lens */
export function flight(): Solid[] {
  const { from, n, run, half } = FLIGHT, at = (x: number, y: number, z: number, hx: number, hy: number, hz: number, tone: Solid['tone']): Solid => ({ tone, x, y, z, hx, hy, hz });
  return [...Array.from({ length: n - 1 }, (_, i): Solid => { const top = DECK - (i + 1) * RISE, h = top - STREET; return at(from - (i + 0.5) * run, STREET + h / 2, ROOFED.z, run / 2, h / 2, half, 'floor'); })];
}
