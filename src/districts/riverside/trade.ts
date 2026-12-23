// Two who live by the quay's southern end: a trader who sells what the river leaves, washed and hung up to dry, and Lady Sung's dice under four bamboo poles,
// where one loses to her before one has met her. Both are ten metres from any gang.
import { tableLamp, type Gambling } from '../../life/table-look';
import { WARM, lantern } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { ball, bowl } from '../../look/things/make';
import { STREET, TRADER, by, over } from './where';

const RAD = Math.PI / 180;
const DICE = { z: -72.9, out: 11.4 } as const, HANGS = 3.1;
/** whoever sits down looks over the table to the river */
export const GAME: Gambling = { spot: { id: 'riverside dice', at: by(DICE.z, DICE.out, STREET + 0.03), turn: over(DICE.z) + 90 * RAD, hangs: HANGS }, game: 'dice', name: 'Dice on the quay', word: 'Sit down and play dice', hat: 'opera-hat' };
const POLE: Paint = { scan: 'wood-dark', tint: [0.9, 0.74, 0.5], grime: 0.5 }, PLANK: Paint = { scan: 'wood-planks', tint: [1.1, 0.86, 0.6], grime: 0.5, wet: 0.3 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.5, 0.4, 0.33], grime: 0.8, wet: 0.5 };
const plain = (r: number, g: number, b: number, wet = 0.2): Paint => ({ scan: 'plain', tint: [r, g, b], wet, grime: 0.5 });
/** four poles, a patched sail over them that hangs deep, and the lamp of the table from its cross-pole */
function sail(s: Shape): void {
  const W = 1.95, n = 14, high = 3.35, at = (u: number, v: number): V3 => [-W + 2 * W * u, high - 0.42 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) - 0.28 * v - 0.03 * Math.sin(u * 19) * Math.sin(v * Math.PI), -W + 2 * W * v];
  for (const x of [-W, W]) for (const z of [-W, W]) s.tube([[x, 0, z], [x * 0.995, 1.6, z], [x, high - (z > 0 ? 0.28 : 0) + 0.12, z]], 0.042, POLE, 7);
  for (const z of [-W, W]) s.tube([[-W - 0.15, high - (z > 0 ? 0.28 : 0), z], [W + 0.15, high - (z > 0 ? 0.28 : 0), z]], 0.03, POLE, 6); s.tube([[-W, HANGS - 0.02, 0], [W, HANGS - 0.02, 0]], 0.028, POLE, 6);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const u = i / n, v = j / n, e = 1 / n, patch = Math.floor(i / 5) * 3 + Math.floor(j / 6), seam = i % 5 === 0 || j % 6 === 0 ? 0.62 : 1, k = seam * (0.8 + 0.3 * Math.abs(Math.sin(patch * 2.7))) * (1 - 0.35 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI)), c: V3 = patch % 4 === 1 ? [0.2, 0.05, 0.035] : patch % 4 === 3 ? [0.05, 0.1, 0.1] : [0.3, 0.22, 0.13];
    const a = at(u, v + e), b = at(u + e, v + e), f = at(u + e, v), g = at(u, v), low = (p: V3): V3 => [p[0], p[1] - 0.012, p[2]]; s.quad(a, b, f, g, plain(c[0] * k, c[1] * k, c[2] * k)); s.quad(low(b), low(a), low(g), low(f), plain(c[0] * k * 0.5, c[1] * k * 0.5, c[2] * k * 0.5)); }
  for (const [x, z, rose] of [[-W + 0.25, W, 1], [0, W, 0], [W - 0.25, W, 1]] as const) s.at([x, high - 0.86, z], 0, () => lantern(s, { size: 0.17, colour: rose ? [1, 0.14, 0.18] : [1, 0.5, 0.13] }));
}
/** his counter, planks on two chests, and what lies on it: a clock that stopped, lamps, bowls, a coil of chain, a boot, bottles. Behind him it hangs on a line */
function finds(s: Shape): void {
  s.box([-1.15, 0.78, -0.32], [1.15, 0.84, 0.32], PLANK, { bevel: 0.01 }); for (const x of [-0.8, 0.8]) { s.box([x - 0.3, 0, -0.25], [x + 0.3, 0.78, 0.25], { ...PLANK, tint: [0.62, 0.46, 0.32] }, { bevel: 0.015 }); for (const y of [0.2, 0.6]) s.box([x - 0.31, y - 0.02, -0.26], [x + 0.31, y + 0.02, 0.26], IRON); }
  const T = 0.84, BRASS: Paint = { scan: 'plain', tint: [0.5, 0.32, 0.11], metal: 1, wet: 0.5, grime: 0.4 }, GLASS = plain(0.05, 0.16, 0.12, 1);
  s.at([-0.85, T, 0], 12, () => { s.box([-0.15, 0, -0.08], [0.15, 0.36, 0.08], { scan: 'wood-dark', tint: [0.8, 0.5, 0.34], wet: 0.5 }, { bevel: 0.02 }); s.tube([[0, 0.22, 0.08], [0, 0.22, 0.09]], 0.105, plain(0.6, 0.55, 0.42), 16, true); for (const [dx, dy] of [[0.05, 0.05], [-0.02, 0.07]] as const) s.tube([[0, 0.22, 0.094], [dx, 0.22 + dy, 0.094]], 0.005, plain(0.01, 0.01, 0.01), 4); });
  for (let i = 0; i < 4; i++) s.tube([[-0.45 + i * 0.09, T, 0.12 - (i % 2) * 0.13], [-0.45 + i * 0.09, T + 0.17, 0.12 - (i % 2) * 0.13], [-0.45 + i * 0.09, T + 0.27, 0.12 - (i % 2) * 0.13]], i % 2 ? 0.034 : 0.04, i % 3 ? GLASS : plain(0.2, 0.09, 0.03, 1), 8, true);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; s.tube([[0.12 + 0.12 * Math.cos(a), T + 0.02 + i * 0.004, 0.05 + 0.1 * Math.sin(a)], [0.12 + 0.12 * Math.cos(a + 0.6), T + 0.03 + i * 0.004, 0.05 + 0.1 * Math.sin(a + 0.6)]], 0.018, IRON, 6, true); }
  bowl(s, [0.42, T, 0.1], 0.12, 0.08, plain(0.42, 0.5, 0.52, 0.8), plain(0.2, 0.26, 0.3)); for (let i = 0; i < 7; i++) ball(s, [0.42 + 0.05 * Math.cos(i * 2.4), T + 0.055, 0.1 + 0.05 * Math.sin(i * 2.4)], 0.018, i % 2 ? BRASS : plain(0.6, 0.6, 0.55, 0.9), 6, 0.6);
  s.at([0.86, T, -0.02], -20, () => { s.tube([[0, 0, 0], [0, 0.05, 0]], 0.09, BRASS, 12, true); s.tube([[0, 0.05, 0], [0, 0.2, 0]], 0.055, plain(0.5, 0.42, 0.2, 1), 10); s.tube([[0, 0.2, 0], [0, 0.25, 0]], 0.07, BRASS, 12, true); s.tube([[-0.08, 0.05, 0], [-0.09, 0.2, 0], [0, 0.34, 0], [0.09, 0.2, 0], [0.08, 0.05, 0]], 0.006, BRASS, 5); });
  // (his line, to which all is pegged that must dry: a coat, a net, a red scarf nobody has asked for)
  for (const x of [-1.5, 1.5]) s.tube([[x, 0, -1.35], [x, 2.5, -1.35]], 0.035, POLE, 7); const sag = (x: number): number => 2.4 - 0.12 * (1 - (x / 1.5) ** 2); s.tube(Array.from({ length: 9 }, (_, i): V3 => { const x = -1.5 + i * 0.375; return [x, sag(x), -1.35]; }), 0.008, plain(0.3, 0.24, 0.15), 4);
  for (const [x, w, h, c] of [[-1.05, 0.5, 0.95, [0.05, 0.08, 0.13]], [-0.4, 0.34, 1.2, [0.34, 0.03, 0.028]], [0.35, 0.62, 0.8, [0.2, 0.17, 0.1]], [1.05, 0.44, 1, [0.09, 0.13, 0.08]]] as const) for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const p = (a: number, b: number): V3 => [x - w / 2 + (w * a) / 6, sag(x) - (h * b) / 5 - (b === 5 ? 0.03 * Math.sin(a * 2 + x) : 0), -1.35 + 0.035 * Math.sin(a * 2.2 + x * 5) * (b / 5)], k = 0.8 + 0.25 * Math.sin(i * 1.9 + j), t = plain(c[0] * k, c[1] * k, c[2] * k, 0.5), q = [p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)] as const; s.quad(...q, t); s.quad(q[1], q[0], q[3], q[2], t); }
  s.tube([[-1.5, 2.5, -1.35], [-1.5, 2.55, -0.9], [-1.5, 2.45, -0.55]], 0.02, IRON, 6); ball(s, [-1.5, 2.33, -0.55], 0.055, { scan: 'plain', tint: [1, 0.6, 0.24], glow: 1 }, 9, 1.15); s.lamp({ at: [-1.35, 2.2, -0.35], colour: WARM, power: 16, reach: 6, kind: 'lamp' });
}
export function trade(s: Shape): void {
  { const p = by(DICE.z, DICE.out); s.at([p.x, STREET + 0.03, p.z], over(DICE.z) / RAD, () => sail(s)); s.lamp(tableLamp(GAME.spot)); }
  const p = by(TRADER.z, TRADER.out); s.at([p.x, STREET + 0.03, p.z], over(TRADER.z) / RAD, () => finds(s));
}
/** his counter; the table and its people are the game's own */
export const tradeBlocks = (): { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }[] => { const p = by(TRADER.z, TRADER.out); return [{ x: p.x, y: STREET + 0.42, z: p.z, hx: 1.15, hy: 0.42, hz: 0.32, yaw: over(TRADER.z) }]; };
