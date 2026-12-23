// Tea for whoever has buried somebody: a table under undyed cloth against the gold beater's north wall, a clay stove with a copper kettle beside it, and a bench
// to sit down on under the light of the niche. In its own metres: the front to +z, where the guest stands; behind the table there is room for who pours.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { P, type Paint, type Shape, type V3 } from '../../one/m4/paints';
import { lantern } from './paper';

/** its middle in the hollow; it looks north, to the court */
export const TEA = { q: -6.5, s: 4.55, turn: 180, wide: 1.9, deep: 0.56, high: 0.88 } as const;
/** the stove and the bench, from the table's middle */
const STOVE = { x: 1.25, z: -0.1 } as const, BENCH = { x: -1.75, z: 0.95, half: 0.55 } as const;
const plain = (r: number, g: number, b: number, wet = 0): Paint => ({ scan: 'plain', tint: [r, g, b], wet }), LINEN = plain(0.5, 0.46, 0.37), CLAY: Paint = { scan: 'plain', tint: [0.13, 0.062, 0.036], wet: 0.1 }, COPPER: Paint = { scan: 'plain', tint: [0.4, 0.2, 0.11], metal: 1, wet: 0.5 }, CHINA = plain(0.55, 0.53, 0.46, 0.7), POLE = plain(0.3, 0.2, 0.09), TEAS = plain(0.13, 0.045, 0.012, 1), EMBER: Paint = { scan: 'plain', tint: [1, 0.24, 0.04], glow: 1.1, wet: 0 };
/** turned on a wheel: radius and height, from the foot up */
function turned(s: Shape, rows: readonly (readonly [r: number, y: number])[], paint: Paint, n = 16): void {
  const at = (i: number, k: number): V3 => { const a = (k / n) * Math.PI * 2, [r, y] = rows[i]!; return [Math.cos(a) * r, y, Math.sin(a) * r]; }; for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) s.quad(at(i, k + 1), at(i, k), at(i + 1, k), at(i + 1, k + 1), paint);
}
const both = (s: Shape, a: V3, b: V3, c: V3, d: V3, p: Paint): void => { s.quad(a, b, c, d, p); s.quad(b, a, d, c, p); };
/** a bowl without a handle; `full`: tea in it */
function cup(s: Shape, full: boolean): void { turned(s, [[0.022, 0], [0.024, 0.012], [0.042, 0.045], [0.046, 0.058], [0.042, 0.058], [0.034, 0.03], [0, 0.02]], CHINA, 12); if (full) s.quad([-0.026, 0.05, -0.026], [-0.026, 0.05, 0.026], [0.026, 0.05, 0.026], [0.026, 0.05, -0.026], TEAS); }

export function tea(s: Shape): void {
  const w = TEA.wide / 2, d = TEA.deep / 2, y = TEA.high, r = (k: number): number => hash2(2600, k);
  s.box([-w, y - 0.05, -d], [w, y, d], P.planks, { bevel: 0.01 }); for (const x of [-w + 0.06, w - 0.06]) for (const z of [-d + 0.05, d - 0.05]) s.box([x - 0.03, 0, z - 0.03], [x + 0.03, y - 0.05, z + 0.03], P.wood, { skip: 'yY' });
  // the cloth hangs over the front in folds, longer at one end
  const n = 18, low = (i: number): number => 0.2 + (i / n) * 0.1 + r(i) * 0.03, out = (i: number): number => d + 0.015 + (i % 2 ? 0.03 : 0); for (let i = 0; i < n; i++) { const a = -w + (i / n) * w * 2, b = -w + ((i + 1) / n) * w * 2; both(s, [a, low(i), out(i)], [b, low(i + 1), out(i + 1)], [b, y + 0.004, d], [a, y + 0.004, d], LINEN); } s.quad([-w, y + 0.004, d], [w, y + 0.004, d], [w, y + 0.004, -d], [-w, y + 0.004, -d], LINEN);
  // bowls in stacks, turned over; three are poured
  for (const [i, x] of [-0.78, -0.62, -0.45, 0.5, 0.66].entries()) for (let k = 0, many = 2 + Math.floor(r(i + 40) * 4); k < many; k++) s.at([x, y + 0.006 + k * 0.021, -0.1 + r(i + 50) * 0.08], 0, () => cup(s, false)); for (const [x, z] of [[-0.12, 0.13], [0.06, 0.15], [0.25, 0.1]] as const) s.at([x, y + 0.006, z], 0, () => cup(s, true));
  // a dish of sweets for the bitter taste, and a jar of leaves with a red paper on it
  s.at([0.82, y + 0.004, 0.08], 0, () => { turned(s, [[0.05, 0], [0.11, 0.02], [0.115, 0.03], [0, 0.022]], CHINA, 14); for (let k = 0; k < 9; k++) { const a = k * 2.4, q = 0.022 * Math.sqrt(k); s.box([Math.cos(a) * q - 0.016, 0.024, Math.sin(a) * q - 0.012], [Math.cos(a) * q + 0.016, 0.046 + (k < 4 ? 0.014 : 0), Math.sin(a) * q + 0.012], k % 3 ? plain(0.5, 0.25, 0.05, 0.3) : plain(0.42, 0.04, 0.03, 0.3), { bevel: 0.005 }); } });
  s.at([0.36, y + 0.004, -0.14], 0, () => { turned(s, [[0.075, 0], [0.1, 0.06], [0.1, 0.17], [0.06, 0.215], [0.062, 0.235], [0, 0.245]], CLAY); s.at([0, 0, 0], 0, () => s.quad([-0.045, 0.07, 0.101], [0.045, 0.07, 0.101], [0.045, 0.155, 0.101], [-0.045, 0.155, 0.101], plain(0.45, 0.03, 0.02))); });
  // the stove: clay, its mouth red; on it the kettle, copper, black at the bottom
  s.at([STOVE.x, 0, STOVE.z], 0, () => {
    turned(s, [[0.24, 0.02], [0.28, 0.1], [0.27, 0.5], [0.29, 0.56], [0.24, 0.57], [0.2, 0.5]], CLAY, 18); s.box([-0.1, 0.12, 0.262], [0.1, 0.27, 0.272], EMBER, { skip: 'z' }); for (const [a, b] of [[[-0.125, 0.1], [0.125, 0.12]], [[-0.125, 0.27], [0.125, 0.29]], [[-0.125, 0.12], [-0.1, 0.27]], [[0.1, 0.12], [0.125, 0.27]]] as const) s.box([a[0], a[1], 0.255], [b[0], b[1], 0.29], CLAY);
    for (let k = 0; k < 5; k++) { const a = k * 1.3; s.box([Math.cos(a) * 0.1 - 0.035, 0.5, Math.sin(a) * 0.1 - 0.03], [Math.cos(a) * 0.1 + 0.035, 0.535, Math.sin(a) * 0.1 + 0.03], EMBER); }
    s.at([0, 0.58, 0], 30, () => { turned(s, [[0.15, 0], [0.2, 0.03], [0.215, 0.11], [0.18, 0.2], [0.09, 0.245], [0.085, 0.26], [0.03, 0.275], [0, 0.275]], COPPER, 20); turned(s, [[0.012, 0.275], [0.026, 0.295], [0.02, 0.315], [0, 0.32]], P.wood, 8); s.tube([[0.18, 0.09, 0], [0.27, 0.13, 0], [0.31, 0.235, 0]], 0.022, COPPER, 8, true); s.tube([[-0.13, 0.215, 0], [-0.14, 0.34, 0], [0, 0.42, 0], [0.14, 0.34, 0], [0.13, 0.215, 0]], 0.011, P.iron, 6); });
    s.lamp({ at: [0, 0.22, 1.05], colour: [1, 0.35, 0.12], power: 2.6, reach: 2.2, kind: 'lamp' });
  });
  // undyed cloth over it all on bamboo, for a house in mourning; it hangs through in the middle, and a corner has come loose
  const m = 8, top = (i: number, j: number): V3 => { const u = i / m, v = j / 4; return [-1.3 + u * 2.82, 2.72 - v * 0.34 - 0.34 * u * (1 - u), -0.52 + v * 1.55]; }; for (let i = 0; i < m; i++) { for (let j = 0; j < 4; j++) both(s, top(i, j + 1), top(i + 1, j + 1), top(i + 1, j), top(i, j), LINEN); const a = top(i, 4), b = top(i + 1, 4), h = 0.16 + (i % 2) * 0.05 + (i === 0 ? 0.22 : 0); both(s, [a[0], a[1] - h, a[2] + 0.02], [b[0], b[1] - h, b[2] + 0.02], b, a, LINEN); }
  for (const x of [-1.28, 1.5]) { s.tube([[x, 0, -0.48], [x, 2.75, -0.48]], 0.028, POLE, 6); s.tube([[x, 0, 0.98], [x, 2.42, 0.98]], 0.028, POLE, 6); } s.at([-0.55, 2.26, 0.8], 30, () => lantern(s, 0.3)); s.lamp({ at: [-0.45, 1.75, 0.7], colour: [1, 0.68, 0.36], power: 15, reach: 5.5, kind: 'lamp' });
  // the bench
  s.at([BENCH.x, 0, BENCH.z], 90, () => { const h = BENCH.half; s.box([-h, 0.42, -0.14], [h, 0.47, 0.14], P.planks, { bevel: 0.012 }); for (const x of [-h + 0.12, h - 0.12]) s.box([x - 0.025, 0, -0.11], [x + 0.025, 0.42, 0.11], P.wood, { skip: 'yY' }); });
}
/** solid, in its own metres */
export const TEA_SOLID: readonly Solid[] = [{ x: 0, y: TEA.high / 2, z: 0, hx: TEA.wide / 2, hy: TEA.high / 2, hz: TEA.deep / 2, tone: 'wall' }, { x: STOVE.x, y: 0.42, z: STOVE.z, hx: 0.27, hy: 0.42, hz: 0.27, tone: 'wall' }, { x: BENCH.x, y: 0.23, z: BENCH.z, hx: 0.14, hy: 0.23, hz: BENCH.half, tone: 'wall' }];
